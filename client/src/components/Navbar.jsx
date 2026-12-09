import { useContext, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import useAuth from "../stores/useAuth";
import { socketContext } from "../contexts/initialContext";
import { toast } from "../helpers/toast";
import Logo from "./Logo";
import Icon from "./Icon";
import Avatar from "./Avatar";
import Button from "./Button";

import { EASE } from "../helpers/motion";

const PUBLIC_LINKS = [
  { to: "/spots", label: "Spots" },
  { to: "/tutorials", label: "Tutorials" },
];

const MEMBER_LINKS = [
  { to: "/coach", label: "AI Coach" },
  { to: "/activities", label: "Sessions" },
  { to: "/crew", label: "Crew" },
];

// Titik hijau + jumlah skater yang lagi online (realtime dari Socket.IO)
function OnlineBadge() {
  const { isConnected, onlineCount } = useContext(socketContext);
  if (!isConnected) return null;

  return (
    <span className="mr-1 hidden items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-dim lg:flex" title="Skaters online right now">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      {onlineCount} online
    </span>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const user = useAuth((state) => state.user);
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const logout = useAuth((state) => state.logout);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { scrollY } = useScroll();

  // Slide away while scrolling down, come back on the way up.
  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    setHidden(y > previous && y > 200 && !open);
    setScrolled(y > 20);
  });

  const links = isAuthenticated ? [...PUBLIC_LINKS, ...MEMBER_LINKS] : PUBLIC_LINKS;
  const mobileLinks = [...links, ...(isAuthenticated ? [{ to: "/favorites", label: "Favorites" }] : [])];
  const close = () => setOpen(false);
  const name = user?.displayName || user?.username;
  const isActive = (to) => pathname === to || pathname.startsWith(`${to}/`);

  function handleLogout() {
    logout();
    close();
    toast({ text: "Signed out. See you on the next session." });
    navigate("/");
  }

  return (
    <motion.header
      animate={{ y: hidden ? "-100%" : "0%" }}
      transition={{ duration: 0.35, ease: EASE }}
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled || open ? "border-line/70 bg-ink/75 backdrop-blur-xl" : "border-transparent bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8" aria-label="Main">
        <Logo onClick={close} />

        <div className="hidden items-center rounded-full border border-line/80 bg-panel/60 p-1 backdrop-blur-md md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={`relative isolate rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                isActive(link.to) ? "text-ink" : "text-dim hover:text-fg"
              }`}
            >
              {isActive(link.to) && (
                <motion.span
                  layoutId="nav-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-full bg-accent"
                />
              )}
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          <OnlineBadge />
          {isAuthenticated ? (
            <>
              <NavLink
                to="/favorites"
                aria-label="Favorites"
                className={({ isActive: active }) =>
                  `flex size-10 items-center justify-center rounded-full transition-colors hover:bg-white/5 ${active ? "text-accent" : "text-dim hover:text-fg"}`
                }
              >
                <Icon name="heart" />
              </NavLink>
              <NavLink to="/profile" className="flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 transition-colors hover:bg-white/5">
                <Avatar src={user?.avatarUrl} name={name} className="size-8 text-[11px]" />
                <span className="max-w-32 truncate text-sm font-medium">{name}</span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="flex size-10 items-center justify-center rounded-full text-dim transition-colors hover:bg-white/5 hover:text-fg"
              >
                <Icon name="logOut" className="size-[18px]" />
              </button>
            </>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="sm">
                Sign in
              </Button>
              <Button to="/register" size="sm">
                Join free
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="relative flex size-10 items-center justify-center rounded-full border border-line md:hidden"
        >
          <span className={`absolute h-0.5 w-4 rounded bg-fg transition-transform duration-300 ${open ? "rotate-45" : "-translate-y-1"}`} />
          <span className={`absolute h-0.5 w-4 rounded bg-fg transition-transform duration-300 ${open ? "-rotate-45" : "translate-y-1"}`} />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden border-t border-line bg-ink md:hidden"
          >
            <div className="px-5 pt-4 pb-6">
              {isAuthenticated && (
                <NavLink to="/profile" onClick={close} className="mb-4 flex items-center gap-3 rounded-xl bg-panel p-3">
                  <Avatar src={user?.avatarUrl} name={name} className="size-10 text-xs" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{name}</p>
                    <p className="truncate text-xs text-mute">{user?.email}</p>
                  </div>
                </NavLink>
              )}
              {mobileLinks.map((link, i) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.05, duration: 0.4, ease: EASE }}
                >
                  <NavLink
                    to={link.to}
                    onClick={close}
                    className={`flex items-center justify-between border-b border-line py-3.5 font-display text-4xl transition-colors ${
                      isActive(link.to) ? "text-accent" : "text-fg"
                    }`}
                  >
                    {link.label}
                    <Icon name="arrowUpRight" className="size-5 text-mute" />
                  </NavLink>
                </motion.div>
              ))}
              <div className="mt-6 flex gap-3">
                {isAuthenticated ? (
                  <Button variant="outline" onClick={handleLogout} className="w-full">
                    <Icon name="logOut" className="size-4" /> Sign out
                  </Button>
                ) : (
                  <>
                    <Button to="/login" variant="outline" onClick={close} className="flex-1">
                      Sign in
                    </Button>
                    <Button to="/register" onClick={close} className="flex-1">
                      Join free
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
