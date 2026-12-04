import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import api from "@/lib/api";
import authStore from "@/store/authStore";
import Icon from "@/components/Icon";
import Button from "@/components/Button";
import SpotCard from "@/components/SpotCard";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1773319358009-d44eb59a0e7e?auto=format&fit=crop&fm=jpg&q=85&w=2400";

const TUTORIAL_IMAGE =
  "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200/9ff134176735959.64ca211c676ab.jpg";

export default function Home() {
  const [spots, setSpots] = useState([]);
  const [loadingSpots, setLoadingSpots] = useState(true);
  const [spotError, setSpotError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const navigate = useNavigate();
  const user = authStore.getUser();
  const isAuthenticated = authStore.isAuthenticated();

  useEffect(() => {
    let active = true;

    async function loadSpots() {
      try {
        setLoadingSpots(true);
        setSpotError("");

        const { data } = await api.get("/spots", {
          params: { limit: 3 },
        });

        if (!active) return;
        setSpots(data.spots || []);
      } catch (err) {
        if (!active) return;

        setSpotError(
          err.response?.data?.message || "Failed to load spots."
        );
      } finally {
        if (active) setLoadingSpots(false);
      }
    }

    loadSpots();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retrySpots = () => {
    setLoadingSpots(true);
    setSpotError("");
    setReloadKey((current) => current + 1);
  };

  return (
    <main className="overflow-hidden bg-[#101923] text-white">

      {/* HERO */}
      <section className="relative flex min-h-[680px] items-end overflow-hidden lg:min-h-[760px]">
        <img
          src={HERO_IMAGE}
          alt="Skateboarder riding at a night skatepark"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute inset-0 bg-[#0b1725]/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08111e]/85 via-[#101d2b]/35 to-[#101923]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101923] via-transparent to-[#08111e]/35" />

        <div className="relative z-10 mx-auto w-full max-w-7xl -translate-y-14 px-6 pb-36 pt-32 lg:-translate-y-16 lg:pb-40">
          <p className="mb-6 text-sm uppercase tracking-[0.35em] text-slate-300/80">
            Skateboarding is a lifestyle
          </p>

          <h1 className="max-w-5xl font-display text-6xl font-black leading-[0.88] tracking-tight sm:text-7xl lg:text-8xl xl:text-9xl">
            FIND YOUR
            <br />
            OWN LINE.
            <br />
            <span className="text-slate-300/55">RIDE FREE.</span>
          </h1>

          <div className="mt-8 max-w-xl">
            <p className="text-base leading-relaxed text-white/80 sm:text-lg">
              Discover skate spots, explore tutorials, and keep
              progressing. Your next skate session starts here.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                onClick={() => navigate("/spots")}
                className="px-7 py-3.5 text-base !bg-white !text-black hover:!bg-slate-200"
              >
                Explore Spots
                <Icon name="arrowUpRight" className="h-4 w-4" />
              </Button>

              <Button
                variant="secondary"
                onClick={() => navigate("/tutorials")}
                className="px-7 py-3.5 text-base"
              >
                Watch Tutorials
                <Icon name="arrowUpRight" className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* INTRO */}
      <section className="border-y border-white/10 bg-[#101923] py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              01 / The skate culture
            </p>

            <h2 className="font-display text-5xl font-black leading-[0.95] sm:text-6xl lg:text-7xl">
              THIS IS
              <br />
              <span className="text-slate-400">OUR CULTURE.</span>
            </h2>

            <div className="mt-8 h-1 w-16 bg-slate-400" />
          </div>

          <div className="border-l-2 border-slate-500/50 py-3 pl-7 lg:pl-10">
            <p className="max-w-xl text-lg leading-relaxed text-slate-300">
              From the first push to landing a trick you've been
              practicing for weeks. Skateboarding is about freedom,
              creativity, and the people you meet along the way.
              Find your place in the community.
            </p>

            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
              Discover. Learn. Skate.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURED SPOTS */}
      <section className="border-b border-white/10 bg-[#172330] py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
                02 / Find your ground
              </p>

              <h2 className="font-display text-5xl font-black sm:text-6xl lg:text-7xl">
                SKATE
                <br />
                <span className="text-slate-400">SPOTS.</span>
              </h2>

              <p className="mt-5 max-w-lg leading-relaxed text-slate-300/70">
                Explore places, discover new skateparks, and find
                your next session.
              </p>
            </div>

            <Link
              to="/spots"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-white transition-colors hover:text-slate-300"
            >
              View all spots
              <Icon
                name="arrowUpRight"
                className="h-4 w-4 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </Link>
          </div>

          {loadingSpots ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[320px] animate-pulse border border-white/10 bg-white/5"
                />
              ))}
            </div>
          ) : spotError ? (
            <div className="border border-white/15 bg-[#101923] py-20 text-center">
              <p className="mb-4 text-slate-300">{spotError}</p>
              <Button variant="outline" onClick={retrySpots}>
                Try again
              </Button>
            </div>
          ) : spots.length === 0 ? (
            <div className="border border-white/15 bg-[#101923] py-20 text-center">
              <p className="mb-4 text-slate-300">
                No spots yet. Be the first to add one!
              </p>

              {isAuthenticated && (
                <Button onClick={() => navigate("/spots/create")}>
                  Add a spot
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {spots.map((spot) => (
                <SpotCard
                  key={spot.id}
                  spot={spot}
                  currentUserId={user?.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* TUTORIALS */}
      <section className="relative min-h-[520px] overflow-hidden">
        <img
          src={TUTORIAL_IMAGE}
          alt="Skateboarder practicing a trick at a skatepark"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute inset-0 bg-[#091421]/75" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#091421]/95 via-[#101923]/55 to-transparent" />

        <div className="relative z-10 mx-auto flex min-h-[520px] max-w-7xl items-center px-6 py-24">
          <div className="max-w-3xl">
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.3em] text-slate-300/70">
              03 / Learn something new
            </p>

            <h2 className="font-display text-5xl font-black leading-[0.95] sm:text-6xl lg:text-7xl">
              KEEP
              <br />
              PUSHING.
              <br />
              <span className="text-slate-400">KEEP LEARNING.</span>
            </h2>

            <p className="mt-7 max-w-lg leading-relaxed text-slate-200/75">
              Explore skateboarding tutorials, discover new tricks,
              and take your skills to the next level.
            </p>

            <Button
              onClick={() => navigate("/tutorials")}
              className="mt-8 px-7 py-3.5 text-base !bg-white !text-black hover:!bg-slate-200"
            >
              Explore Tutorials
              <Icon name="arrowUpRight" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>


      {/* AI COACH */}
      <section className="relative overflow-hidden border-y border-white/10 bg-[#101923] py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-6 lg:grid-cols-2 lg:gap-20">

          {/* LEFT CONTENT */}
          <div>
            <div className="mb-7 flex items-center gap-4">
              <span className="text-xs font-bold tracking-[0.3em] text-slate-400">
                04
              </span>
              <span className="h-px w-10 bg-slate-500" />
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">
                Your personal skate assistant
              </p>
            </div>

            <h2 className="font-display text-5xl font-black leading-[0.95] sm:text-6xl lg:text-7xl">
              GET BETTER.
              <br />
              <span className="text-slate-400">ONE TRICK</span>
              <br />
              AT A TIME.
            </h2>

            <p className="mt-7 max-w-lg text-base leading-relaxed text-slate-300/70 sm:text-lg">
              Every skater has their own journey. Get personalized
              training recommendations and practical advice to
              improve your skills, build confidence, and land
              your next trick.
            </p>

            <Button
              onClick={() => navigate("/coach")}
              className="mt-9 px-8 py-4 text-base !bg-white !text-black hover:!bg-slate-200"
            >
              Meet AI Coach
              <Icon name="arrowUpRight" className="h-4 w-4" />
            </Button>
          </div>

          {/* RIGHT VISUAL PANEL */}
          <div className="relative">
            <div className="relative min-h-[390px] overflow-hidden border border-white/10 bg-[#1b2b3b] p-8 sm:p-10 lg:min-h-[440px]">

              {/* Decorative background */}
              <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border border-white/[0.08]" />
              <div className="pointer-events-none absolute -right-10 -top-14 h-60 w-60 rounded-full border border-white/[0.08]" />
              <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full border border-white/[0.06]" />

              <div className="relative flex h-full min-h-[330px] flex-col justify-between">

                {/* TOP LABEL */}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-slate-300/60">
                    SKATEBASE / AI
                  </span>

                  <span className="border border-white/20 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-300">
                    Your coach
                  </span>
                </div>

                {/* CENTRAL GRAPHIC */}
                <div className="my-10">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-slate-300/30 bg-white/[0.04]">
                    <svg
                      viewBox="0 0 48 48"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-9 w-9 text-slate-200"
                      aria-hidden="true"
                    >
                      <path d="M24 5 L28 19 L43 24 L28 29 L24 43 L19 29 L5 24 L19 19 Z" />
                      <path d="M38 5 L40 11 L46 13 L40 15 L38 21 L36 15 L30 13 L36 11 Z" />
                    </svg>
                  </div>

                  <p className="mt-8 max-w-md font-display text-4xl font-black leading-tight sm:text-5xl">
                    PUSH YOUR
                    <br />
                    <span className="text-slate-400">LIMITS.</span>
                  </p>

                  <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300/60">
                    Progress is personal. Make every session count.
                  </p>
                </div>

                {/* BOTTOM LABEL */}
                <div className="flex items-center justify-between border-t border-white/15 pt-5">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-slate-400">
                    Train smarter. Skate better.
                  </span>

                  <span className="text-xs font-bold tracking-widest text-white/40">
                    04 / 05
                  </span>
                </div>
              </div>
            </div>

            {/* SMALL DECORATIVE LABEL */}
            <p className="mt-4 text-right text-[9px] uppercase tracking-[0.3em] text-slate-500">
              Built for every level of skater
            </p>
          </div>

        </div>
      </section>


      {/* FINAL CTA */}
      <section className="bg-[#0b121b] py-28 lg:py-36">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
            05 / The streets are yours
          </p>

          <h2 className="font-display text-5xl font-black leading-[0.95] sm:text-6xl lg:text-8xl">
            GO FIND
            <br />
            <span className="text-slate-500">YOUR LINE.</span>
          </h2>

          <p className="mx-auto mt-7 max-w-xl leading-relaxed text-slate-300/65">
            Discover new places, learn new tricks, and make every
            session count.
          </p>

          <Button
            onClick={() => navigate("/spots")}
            className="mt-9 px-8 py-3.5 text-base !bg-white !text-black hover:!bg-slate-200"
          >
            Start Exploring
            <Icon name="arrowUpRight" className="h-4 w-4" />
          </Button>
        </div>
      </section>

    </main>
  );
}