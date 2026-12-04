import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import authStore from "@/store/authStore";
import { useFavorites } from "@/store/FavoritesContext";
import api from "@/lib/api";
import GoogleLogin from "@/components/GoogleLogin";
import Icon from "@/components/Icon";
import { toast } from "@/lib/toast";

export default function Login() {
  const { fetchFavorites } = useFavorites();
  const navigate = useNavigate();
  const location = useLocation();
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || "/";

  useEffect(() => {
    (async () => {
      setMounted(true);
      if (authStore.isAuthenticated()) navigate(from, { replace: true });
    })();
  }, [navigate, from]);

  if (!mounted) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      authStore.setToken(data.access_token);
      authStore.setUser(data.user);
      fetchFavorites();
      toast({ text: `Welcome back, ${data.user.displayName || data.user.username || "Skater"}!`, type: "success" });
      navigate(from, { replace: true });
    } catch (error) {
      toast({
        text: error.response?.data?.message || "Login failed. Please try again.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center p-6">
      <Link
        to="/"
        replace
        className="fixed top-4 left-4 z-50 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:text-text hover:bg-skate-surface focus-visible:outline-slate-400"
      >
        <Icon name="chevronLeft" className="w-4 h-4" />
        Back to Home
      </Link>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-slate-200 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-slate-400/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-[#17232e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
          </div>
          <h1 className="font-display text-3xl font-bold text-text">Welcome to SkateBase</h1>
          <p className="text-text-muted text-sm mt-2">Join the community and explore skateboarding.</p>
        </div>

        <div className="rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-lg">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-text-secondary mb-1.5">Email</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-slate-700/70 bg-[#17232e] px-5 py-4 text-slate-100 outline-none transition-colors placeholder:text-slate-500 focus:!border-slate-400 focus:!outline-none focus:!ring-0 focus:!shadow-none"
                style={{
                  outline: "none",
                  boxShadow: "none",
                }}
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-text-secondary mb-1.5">Password</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-700/70 bg-[#17232e] px-5 py-4 text-slate-100 outline-none transition-colors placeholder:text-slate-500 focus:!border-slate-400 focus:!outline-none focus:!ring-0 focus:!shadow-none"
                style={{
                  outline: "none",
                  boxShadow: "none",
                }}
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-slate-200 px-4 py-2.5 text-sm font-bold text-[#17232e] shadow-lg shadow-slate-400/20 transition-colors hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <span className="h-px flex-1 bg-skate-border" />
            <span className="text-xs text-text-muted">OR</span>
            <span className="h-px flex-1 bg-skate-border" />
          </div>

          <GoogleLogin className="w-full" onSuccess={() => navigate(from, { replace: true })} />

          <p className="mt-6 text-xs text-text-muted text-center">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-slate-300 hover:text-white">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
