import { Navigate, useLocation, useNavigate } from "react-router";
import { motion } from "motion/react";
import { Reveal, SplitText } from "./Motion";
import useAuthStore from "@/store/authStore";
import useFavoriteStore from "@/store/favoriteStore";
import { toast } from "@/lib/toast";
import Logo from "./Logo";
import GoogleLogin from "./GoogleLogin";

/**
 * Split-screen frame for Login/Register. Children receive `onAuthenticated`
 * to call with the { access_token, user } payload from the API.
 */
export default function AuthLayout({ title, subtitle, children, footer }) {
  const isAuthenticated = useAuthStore((s) => Boolean(s.token));
  const login = useAuthStore((s) => s.login);
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname || "/";

  if (isAuthenticated) return <Navigate to={from} replace />;

  function onAuthenticated(data) {
    login(data);
    useFavoriteStore.getState().fetchFavorites();
    toast({ text: `Welcome, ${data.user.displayName || data.user.username || "skater"}!`, type: "success" });
    navigate(from, { replace: true });
  }

  return (
    // Locked to one viewport on desktop; the form column scrolls only on very short screens.
    <div className="grid min-h-dvh lg:h-dvh lg:grid-cols-[1.1fr_1fr] lg:overflow-hidden">
      <aside className="relative hidden overflow-hidden lg:block">
        <motion.img
          src="/images/spots/gbk-senayan.jpg"
          alt=""
          initial={{ scale: 1.25 }}
          animate={{ scale: 1.05 }}
          transition={{ duration: 12, ease: "easeOut" }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/60" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo />
          <div>
            <SplitText as="p" lines={["Every line", { text: "starts here.", className: "text-accent" }]} delay={0.2} className="font-display text-6xl xl:text-7xl" />
            <p className="mt-6 max-w-sm text-dim">
              Spots mapped by the community, tutorials that actually help, and a coach that knows your level.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex flex-col px-6 py-8 short:py-4 sm:px-12 lg:overflow-y-auto">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-6 short:py-2">
          <SplitText lines={[title]} className="font-display text-5xl short:text-4xl xl:text-6xl" />
          <Reveal delay={0.15} y={10}>
            <p className="mt-2 mb-7 text-dim short:mb-4">{subtitle}</p>
          </Reveal>

          <Reveal delay={0.25}>{children(onAuthenticated)}</Reveal>

          <div className="my-5 short:my-3 flex items-center gap-4 text-xs text-mute">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          <GoogleLogin onSuccess={onAuthenticated} />

          <p className="mt-6 short:mt-4 text-center text-sm text-dim">{footer}</p>
        </div>
      </main>
    </div>
  );
}
