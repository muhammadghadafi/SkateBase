import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { motion, useScroll, useTransform } from "motion/react";
import api, { errorMessage } from "../helpers/api";
import useAuth from "../stores/useAuth";
import useSpots from "../stores/useSpots";
import Button from "../components/Button";
import Icon from "../components/Icon";
import SpotCard from "../components/SpotCard";
import { EmptyState, ErrorState, SkeletonGrid } from "../components/Page";
import { CountUp, Magnetic, Reveal, SplitText } from "../components/Motion";
import { trackSpotlight } from "../helpers/motion";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1773319358009-d44eb59a0e7e?auto=format&fit=crop&fm=jpg&q=85&w=2400";
const TUTORIAL_IMAGE =
  "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200/9ff134176735959.64ca211c676ab.jpg";

const STYLES = ["Street", "Park", "Vert", "Transition", "Flatground", "Bowl", "Ledges", "Manual pads"];

const FEATURES = [
  { title: "Spots", body: "Parks and street spots mapped by local skaters.", to: "/spots", icon: "mapPin" },
  { title: "Tutorials", body: "Trick breakdowns from YouTube, saved to your library.", to: "/tutorials", icon: "play" },
  { title: "AI Coach", body: "Ask anything. Get plans built around your level.", to: "/coach", icon: "sparkles" },
  { title: "Sessions", body: "Log every session and watch your progress stack up.", to: "/activities", icon: "activity" },
];

/** Circular text badge that spins slowly; scrolls past the hero when clicked. */
function SpinningBadge() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: window.innerHeight * 0.9, behavior: "smooth" })}
      aria-label="Scroll down"
      className="group relative hidden size-36 items-center justify-center md:flex"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 animate-spin-slow">
        <defs>
          <path id="badge-circle" d="M50,50 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0" />
        </defs>
        <text className="fill-fg text-[9.5px] font-bold tracking-[0.28em] uppercase">
          <textPath href="#badge-circle" textLength="246" lengthAdjust="spacing">
            Discover · Learn · Skate · Repeat ·
          </textPath>
        </text>
      </svg>
      <span className="flex size-14 items-center justify-center rounded-full bg-accent text-ink transition-transform duration-300 group-hover:scale-110">
        <Icon name="arrowRight" className="size-5 rotate-90" />
      </span>
    </button>
  );
}

function Hero({ totalSpots, categories }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.1, 1.3]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-40%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="relative isolate -mt-16 flex min-h-[100dvh] items-end overflow-hidden pt-16">
      <motion.img
        src={HERO_IMAGE}
        alt=""
        style={{ y: imageY, scale: imageScale }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4 }}
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/50 to-ink/40" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/90 via-ink/30 to-transparent" />
      {/* Ambient glow */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 60, -40, 0], y: [0, -40, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/3 -left-40 -z-10 size-[520px] rounded-full bg-accent/15 blur-[140px]"
      />

      <motion.div style={{ y: textY, opacity: fade }} className="mx-auto w-full max-w-7xl px-5 pb-[clamp(2rem,7dvh,5rem)] sm:px-8">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="eyebrow mb-6 flex items-center gap-3 !text-fg/70 short:mb-4"
        >
          <span className="h-px w-10 bg-accent" /> Skateboarding is a lifestyle
        </motion.p>

        {/* Ukuran judul ikut lebar DAN tinggi layar, supaya hero muat di laptop layar pendek (zoom 100%) */}
        <SplitText
          lines={["Find your", { text: "own line.", className: "text-accent" }, { text: "Ride free.", className: "text-outline text-fg/60" }]}
          delay={0.2}
          className="font-display text-[clamp(3rem,min(12vw,calc((100dvh-25rem)/3)),10.5rem)]"
        />

        <div className="mt-10 short:mt-6 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Reveal delay={0.7} y={16}>
              <p className="max-w-md text-lg leading-relaxed text-fg/80">
                Discover skate spots, learn new tricks, and train smarter with a coach that adapts to you.
              </p>
            </Reveal>
            <Reveal delay={0.85} y={16} className="mt-8 flex flex-wrap gap-3 short:mt-5">
              <Magnetic>
                <Button to="/spots" size="lg">
                  Explore spots <Icon name="arrowUpRight" className="size-4" />
                </Button>
              </Magnetic>
              <Magnetic>
                <Button to="/tutorials" size="lg" variant="outline" className="backdrop-blur-sm">
                  Watch tutorials
                </Button>
              </Magnetic>
            </Reveal>
          </div>

          <div className="flex items-end gap-10">
            <Reveal delay={1} y={16} className="flex gap-10">
              {[
                { value: totalSpots, label: "Spots mapped" },
                { value: categories, label: "Skate styles" },
                { value: "24/7", label: "AI coaching" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-5xl sm:text-6xl">
                    {stat.value === undefined ? "–" : <CountUp value={stat.value} />}
                  </p>
                  <p className="mt-1 text-xs tracking-wider text-dim uppercase">{stat.label}</p>
                </div>
              ))}
            </Reveal>
            <SpinningBadge />
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/** Two crossing marquee bands. */
function Marquee() {
  const row = [...STYLES, ...STYLES, ...STYLES];
  return (
    <div className="relative -my-4 overflow-hidden py-14" aria-hidden="true">
      <div className="-rotate-2 bg-accent py-4 text-ink">
        <div className="flex w-max animate-marquee">
          {[...row, ...row].map((style, i) => (
            <span key={i} className="flex items-center font-display text-4xl">
              <span className="px-7">{style}</span>
              <Icon name="sparkles" filled className="size-6" />
            </span>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-2 border-y border-line bg-ink/90 py-4 backdrop-blur-sm">
        <div className="flex w-max animate-marquee-reverse">
          {[...row, ...row].map((style, i) => (
            <span key={i} className="flex items-center font-display text-4xl text-outline text-fg/50">
              <span className="px-7">{style}</span>
              <span className="text-accent">✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Four feature cards with a soft hover glow. */
function FeatureList() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
      <Reveal>
        <p className="eyebrow mb-4">02 — Everything in one place</p>
      </Reveal>
      <SplitText as="h2" inView lines={["Built for", { text: "the session.", className: "text-accent" }]} className="mb-12 font-display text-5xl sm:text-6xl" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * 0.08} className="h-full">
            <Link
              to={f.to}
              onMouseMove={trackSpotlight}
              className="spotlight group flex h-full flex-col rounded-2xl border border-line bg-panel p-6 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-line-strong"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent/10 text-accent transition-colors duration-300 group-hover:bg-accent group-hover:text-ink">
                  <Icon name={f.icon} className="size-5" />
                </span>
                <span className="font-mono text-xs text-mute">0{i + 1}</span>
              </div>
              <h3 className="mt-10 font-display text-3xl">{f.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-dim">{f.body}</p>
              <span className="mt-6 flex items-center gap-2 text-sm font-semibold text-fg/70 transition-colors group-hover:text-accent">
                Open <Icon name="arrowRight" className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function TutorialBanner() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-15%", "15%"]);

  return (
    <section ref={ref} className="relative isolate overflow-hidden">
      <motion.img src={TUTORIAL_IMAGE} alt="" loading="lazy" style={{ y, scale: 1.3 }} className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
      <div className="mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-44">
        <Reveal>
          <p className="eyebrow mb-5">03 — Learn something new</p>
        </Reveal>
        <SplitText
          as="h2"
          inView
          lines={["Keep pushing.", { text: "Keep learning.", className: "text-accent" }]}
          className="max-w-3xl font-display text-6xl sm:text-8xl"
        />
        <Reveal delay={0.3}>
          <p className="mt-6 max-w-md leading-relaxed text-fg/75">
            Search any trick and save the tutorials worth rewatching before your next session.
          </p>
          <Magnetic className="mt-10">
            <Button to="/tutorials" variant="light" size="lg">
              Browse tutorials <Icon name="arrowRight" className="size-4" />
            </Button>
          </Magnetic>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const { categories, fetchCategories } = useSpots();
  const [spots, setSpots] = useState([]);
  const [totalSpots, setTotalSpots] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 3 spot terbaru untuk section "Fresh spots"
  async function fetchFeaturedSpots() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/spots", { params: { limit: 3 } });

      setSpots(data.spots || []);
      setTotalSpots(data.totalSpots);
    } catch (error) {
      setError(errorMessage(error, "Failed to load spots."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFeaturedSpots();
    fetchCategories();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- fetch sekali saat halaman dibuka

  return (
    <>
      <Hero totalSpots={totalSpots} categories={categories.length || undefined} />
      <Marquee />

      {/* Featured spots */}
      <section className="mx-auto max-w-7xl px-5 pt-24 pb-8 sm:px-8 lg:pt-32">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Reveal>
              <p className="eyebrow mb-4">01 — Find your ground</p>
            </Reveal>
            <SplitText as="h2" inView lines={["Fresh", { text: "spots.", className: "text-accent" }]} className="font-display text-6xl sm:text-7xl" />
          </div>
          <Reveal delay={0.2}>
            <Link to="/spots" className="group inline-flex items-center gap-3 font-semibold text-dim hover:text-fg">
              View all spots
              <span className="flex size-10 items-center justify-center rounded-full border border-line transition-all duration-300 group-hover:border-accent group-hover:bg-accent group-hover:text-ink">
                <Icon name="arrowUpRight" className="size-4" />
              </span>
            </Link>
          </Reveal>
        </div>

        {loading ? (
          <SkeletonGrid count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchFeaturedSpots} />
        ) : spots.length === 0 ? (
          <EmptyState
            icon="mapPin"
            title="No spots yet"
            description="Be the first to put a spot on the map."
            action={isAuthenticated && <Button to="/spots/create">Add a spot</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {spots.map((spot, i) => (
              <SpotCard key={spot.id} spot={spot} index={i} />
            ))}
          </div>
        )}
      </section>

      <FeatureList />
      <TutorialBanner />

      {/* Final CTA */}
      <section className="relative isolate overflow-hidden px-5 py-32 text-center sm:px-8 lg:py-44">
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/2 left-1/2 -z-10 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-[120px]"
        />
        <Reveal>
          <p className="eyebrow mb-6">04 — The streets are yours</p>
        </Reveal>
        <SplitText
          as="h2"
          inView
          lines={["Go find", { text: "your line.", className: "text-accent" }]}
          className="font-display text-[clamp(4rem,12vw,10rem)]"
        />
        <Reveal delay={0.3}>
          <p className="mx-auto mt-8 max-w-md text-dim">
            {isAuthenticated
              ? "Log today's session or ask your coach what to work on next."
              : "Create a free account to save spots, track sessions, and chat with your AI coach."}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Magnetic>
              <Button to={isAuthenticated ? "/activities/create" : "/register"} size="lg">
                {isAuthenticated ? "Log a session" : "Join free"} <Icon name="arrowUpRight" className="size-4" />
              </Button>
            </Magnetic>
            <Magnetic>
              <Button to={isAuthenticated ? "/coach" : "/spots"} size="lg" variant="outline">
                {isAuthenticated ? "Ask the coach" : "Start exploring"}
              </Button>
            </Magnetic>
          </div>
        </Reveal>
      </section>
    </>
  );
}
