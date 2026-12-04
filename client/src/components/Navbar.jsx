import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import authStore from "@/store/authStore";
import { useFavorites } from "@/store/FavoritesContext";
import { resolveAvatarUrl } from "@/lib/helpers";
import Icon from "./Icon";

function SkateboardLogo() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 w-7"
      aria-hidden="true"
    >
      {/* Skateboard deck */}
      <path
        d="M9 25 Q32 17 55 25"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Truck and axle */}
      <path
        d="M19 25 L19 34 M45 25 L45 34 M14 34 H24 M40 34 H50"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Wheels */}
      <circle
        cx="19"
        cy="41"
        r="4"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <circle
        cx="45"
        cy="41"
        r="4"
        stroke="currentColor"
        strokeWidth="2.4"
      />
    </svg>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const { clear: clearFavorites } = useFavorites();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const user = authStore.getUser();
  const isAuthenticated = authStore.isAuthenticated();

  useEffect(() => {
    (async () => setAvatarFailed(false))();
  }, [user?.avatarUrl]);

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/spots", label: "Spots" },
    { path: "/tutorials", label: "Tutorials" },
    ...(isAuthenticated ? [{ path: "/coach", label: "AI Coach" }] : []),
  ];

  const isActive = (path) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname === path ||
      location.pathname.startsWith(`${path}/`);

  const closeMenu = () => setMenuOpen(false);

  const handleNavigate = (path) => {
    closeMenu();
    navigate(path);
  };

  const handleLogout = () => {
    authStore.clear();
    clearFavorites();
    closeMenu();
    navigate("/");
  };

  return (

    <header
      className="sticky top-0 z-50 w-full border-b border-slate-300/15 text-white shadow-[0_8px_30px_rgba(0,0,0,0.3)] backdrop-blur-2xl"
      style={{
        backgroundColor: "rgba(27, 43, 59, 0.94)",
        backgroundImage: `
      linear-gradient(
        135deg,
        rgba(27, 43, 59, 0.94),
        rgba(13, 17, 23, 0.92)
      ),
      url("https://www.transparenttextures.com/patterns/asfalt-light.png")
    `,
        backgroundRepeat: "repeat",
        backgroundSize: "auto, 200px 200px",
      }}
    >

      <nav
        className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12"
        aria-label="Main navigation"
      >
        <div className="grid h-[68px] grid-cols-[1fr_auto_1fr] items-center md:h-[72px]">

          {/* BRAND */}
          <Link
            to="/"
            onClick={closeMenu}
            aria-label="SkateBase Home"
            className="group flex w-fit items-center gap-2.5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-400/40 bg-slate-400/[0.04] text-slate-100 transition-all duration-300 group-hover:border-slate-200 group-hover:bg-slate-200 group-hover:text-[#101923]">
              <SkateboardLogo />
            </span>

            <span className="flex flex-col leading-none">
              <span className="text-[19px] font-black tracking-[-0.055em] text-white sm:text-[21px]">
                SKATEBASE
              </span>

              <span className="mt-1.5 hidden text-[8px] font-semibold uppercase tracking-[0.2em] text-slate-400 sm:block">
                Discover · Learn · Skate
              </span>
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden h-full items-center justify-center gap-1 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`relative flex h-9 items-center justify-center px-4 text-[12px] font-semibold tracking-wide transition-all duration-200 lg:px-5 ${isActive(link.path)
                  ? "bg-slate-300/[0.12] text-white"
                  : "text-white/50 hover:bg-white/[0.05] hover:text-white"
                  }`}
              >
                {link.label}

                {isActive(link.path) && (
                  <span className="absolute bottom-0 left-4 right-4 h-[2px] bg-slate-300 lg:left-5 lg:right-5" />
                )}
              </Link>
            ))}
          </div>

          {/* DESKTOP ACTIONS */}
          <div className="hidden items-center justify-end gap-4 md:flex">
            {isAuthenticated ? (
              <>
                <Link
                  to="/favorites"
                  className={`flex items-center gap-2 text-xs font-semibold transition-colors ${isActive("/favorites")
                    ? "text-white"
                    : "text-white/50 hover:text-white"
                    }`}
                >
                  <Icon name="heart" className="h-4 w-4" />
                  <span>Favorites</span>
                </Link>

                <span className="h-5 w-px bg-white/15" />

                <button
                  type="button"
                  onClick={() => handleNavigate("/profile")}
                  aria-label="Open profile"
                  className="rounded-full transition-opacity hover:opacity-75"
                >
                  {user?.avatarUrl && !avatarFailed ? (
                    <img
                      src={resolveAvatarUrl(user.avatarUrl)}
                      alt="Profile"
                      referrerPolicy="no-referrer"
onError={() => setAvatarFailed(true)}
                      className="h-8 w-8 rounded-full border border-slate-400/40 object-cover"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-400/40 text-slate-300">
                      <Icon name="user" className="h-4 w-4" />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/45 transition-colors hover:text-white"
                >
                  Logout
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate("/login")}
                className="group flex items-center gap-4 border border-slate-400/50 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.13em] text-white transition-all duration-200 hover:border-slate-200 hover:bg-slate-200 hover:text-[#101923]"
              >
                <span>Sign In</span>
                <Icon
                  name="arrowUpRight"
                  className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </button>
            )}
          </div>

          {/* MOBILE ACTIONS */}
          <div className="col-start-3 flex items-center justify-end gap-3 md:hidden">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => handleNavigate("/profile")}
                aria-label="Open profile"
              >
                {user?.avatarUrl && !avatarFailed ? (
                  <img
                    src={resolveAvatarUrl(user.avatarUrl)}
                    alt="Profile"
                    referrerPolicy="no-referrer"
onError={() => setAvatarFailed(true)}
                    className="h-8 w-8 rounded-full border border-slate-400/40 object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-400/40 text-slate-300">
                    <Icon name="user" className="h-4 w-4" />
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              className="flex h-9 w-9 items-center justify-center border border-white/15 text-white transition-colors hover:bg-white/10"
            >
              <Icon
                name={menuOpen ? "x" : "menu"}
                className="h-5 w-5"
              />
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE NAVIGATION */}
      <div
        id="mobile-navigation"
        className={`grid overflow-hidden border-t border-white/10 bg-[#0d1117] transition-[grid-template-rows,opacity] duration-300 md:hidden ${menuOpen
          ? "grid-rows-[1fr] opacity-100"
          : "grid-rows-[0fr] border-t-transparent opacity-0"
          }`}
        aria-hidden={!menuOpen}
      >
        <div className="overflow-hidden">
          <div className="px-6 pb-6 pt-4">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">
              Navigation
            </p>

            {navLinks.map((link, index) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className={`flex items-center justify-between border-b border-white/[0.08] py-4 text-sm font-semibold transition-colors ${isActive(link.path)
                  ? "text-white"
                  : "text-white/50 hover:text-white"
                  }`}
              >
                <span className="flex items-center gap-4">
                  <span className="w-5 text-[10px] text-slate-500">
                    0{index + 1}
                  </span>
                  {link.label}
                </span>

                {isActive(link.path) && (
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                )}
              </Link>
            ))}

            {isAuthenticated && (
              <Link
                to="/favorites"
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className="flex items-center gap-4 border-b border-white/[0.08] py-4 text-sm font-semibold text-white/60 hover:text-white"
              >
                <Icon name="heart" className="ml-1 h-4 w-4" />
                Favorites
              </Link>
            )}

            <div className="mt-5">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-between py-3 text-sm font-semibold text-white/55 transition-colors hover:text-white"
                >
                  <span>Sign Out</span>
                  <Icon name="logOut" className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNavigate("/login")}
                  tabIndex={menuOpen ? 0 : -1}
                  className="group flex w-full items-center justify-between border border-slate-400/40 px-5 py-3.5 text-xs font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-slate-200 hover:text-[#101923]"
                >
                  <span>Sign In</span>
                  <Icon name="arrowUpRight" className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-6 flex items-center gap-2">
              <SkateboardLogo />
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                Discover · Learn · Skate
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
