import { Link } from "react-router";
import Logo from "./Logo";
import { Reveal } from "./Motion";

const LINKS = [
  { to: "/spots", label: "Spots" },
  { to: "/tutorials", label: "Tutorials" },
  { to: "/coach", label: "AI Coach" },
  { to: "/activities", label: "Sessions" },
  { to: "/favorites", label: "Favorites" },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 pt-16 sm:px-8 md:flex-row md:justify-between">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-mute">Find spots, learn tricks, and log every session. Built by skaters, for skaters.</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-14 gap-y-3 text-sm sm:grid-cols-3">
          {LINKS.map((link) => (
            <Link key={link.to} to={link.to} className="group flex items-center gap-2 text-dim transition-colors hover:text-fg">
              <span className="h-px w-0 bg-accent transition-all duration-300 group-hover:w-4" />
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Oversized wordmark that rises into view */}
      <Reveal y={80} className="pointer-events-none mt-12 select-none" aria-hidden="true">
        <p className="text-outline text-center font-display whitespace-nowrap text-[18.5vw] leading-[0.75] text-line-strong">SkateBase</p>
      </Reveal>

      <div className="mx-auto flex max-w-7xl justify-between px-5 py-6 text-xs text-mute sm:px-8">
        <span>© {new Date().getFullYear()} SkateBase</span>
        <span>Discover · Learn · Skate</span>
      </div>
    </footer>
  );
}
