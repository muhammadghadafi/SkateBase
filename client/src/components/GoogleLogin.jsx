import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import { toast } from "@/lib/toast";

const GOOGLE_CLIENT_ID_META = document.querySelector(
  'meta[name="google-client-id"]',
);

/**
 * GoogleLogin — Google Sign-In using Google Identity Services (ID Token flow).
 *
 * Reads the Google Client ID from a <meta name="google-client-id"> tag in
 * index.html (kept out of source code). On successful credential, posts the
 * ID token to POST /api/auth/google and stores the returned JWT + user.
 */
export default function GoogleLogin({ onSuccess, className = "" }) {
  const navigate = useNavigate();

  const clientId = GOOGLE_CLIENT_ID_META?.getAttribute("content") || "";

  const handleCredentialResponse = useCallback(
    async (credential) => {
      const idToken = credential.credential;
      try {
        const { data } = await api.post("/auth/google", { idToken });
        authStore.setToken(data.access_token);
        authStore.setUser(data.user);
        toast({ text: `Welcome back, ${data.user.displayName || data.user.username || "Skater"}!`, type: "success" });
        if (onSuccess) onSuccess(data.user);
        else navigate("/", { replace: true });
      } catch (error) {
        toast({
          text:
            error.response?.data?.message ||
            "Google sign-in failed. Please try again.",
          type: "error",
        });
      }
    },
    [onSuccess, navigate],
  );

  useEffect(() => {
    if (!clientId) {
      console.warn(
        "SkateBase: Set your Google Client ID in <meta name='google-client-id'> in index.html",
      );
      return;
    }

    const init = () => {
      if (!window.google) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
      });
      window.google.accounts.id.renderButton(
        document.getElementById("google-login-button"),
        {
          theme: "outline",
          size: "large",
          width: "100%",
          text: "signin_with",
          shape: "pill",
          logo_alignment: "center",
        },
      );
    };

    if (window.google) {
      init();
    } else {
      const check = setInterval(() => {
        if (window.google) {
          init();
          clearInterval(check);
        }
      }, 150);
      return () => clearInterval(check);
    }
  }, [clientId, handleCredentialResponse]);

  return (
    <div
      id="google-login-button"
      className={className}
    />
  );
}