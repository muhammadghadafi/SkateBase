import { useEffect, useRef } from "react";
import api, { errorMessage } from "../helpers/api";
import { toast } from "../helpers/toast";

const CLIENT_ID = document.querySelector('meta[name="google-client-id"]')?.content || "";

/**
 * "Sign in with Google" button (Google Identity Services, ID-token flow).
 * Exchanges the Google credential for a SkateBase session via POST /auth/google.
 */
export default function GoogleLogin({ onSuccess }) {
  const containerRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  });

  useEffect(() => {
    if (!CLIENT_ID) return;

    async function handleCredential({ credential }) {
      try {
        const { data } = await api.post("/auth/google", { idToken: credential });
        onSuccessRef.current?.(data);
      } catch (error) {
        toast({ text: errorMessage(error, "Google sign-in failed. Please try again."), type: "error" });
      }
    }

    function render() {
      const el = containerRef.current;
      if (!window.google || !el) return false;
      window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: handleCredential });
      window.google.accounts.id.renderButton(el, {
        theme: "filled_black",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        width: Math.min(400, el.offsetWidth || 400),
      });
      return true;
    }

    if (render()) return;
    // The GIS script loads asynchronously; wait for it.
    const timer = setInterval(() => render() && clearInterval(timer), 200);
    return () => clearInterval(timer);
  }, []);

  if (!CLIENT_ID) return null;
  return <div ref={containerRef} className="flex h-11 w-full justify-center overflow-hidden rounded-lg" />;
}
