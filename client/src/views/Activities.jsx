import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import api, { errorMessage } from "../helpers/api";
import { toast } from "../helpers/toast";
import { capitalize, formatDate } from "../helpers/helpers";
import Button from "../components/Button";
import Icon from "../components/Icon";
import { controlClass } from "../components/Field";
import { Card, EmptyState, ErrorState, Page, PageHeader } from "../components/Page";
import { CountUp, Reveal } from "../components/Motion";

function Stars({ value }) {
  if (!value) return null;
  return (
    <span className="flex gap-0.5 text-accent" aria-label={`Rated ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" filled={n <= value} className={`size-3.5 ${n > value ? "text-line-strong" : ""}`} />
      ))}
    </span>
  );
}

function summarize(activities) {
  const minutes = activities.reduce((sum, a) => sum + (a.durationMinutes || 0), 0);
  const rated = activities.filter((a) => a.rating);
  const avg = rated.length ? rated.reduce((s, a) => s + a.rating, 0) / rated.length : 0;
  const counts = activities.reduce((map, a) => map.set(a.trickName, (map.get(a.trickName) || 0) + 1), new Map());
  const top = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  return [
    { label: "Sessions", value: activities.length },
    { label: "Time on board", value: minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m` },
    { label: "Avg. rating", value: avg ? avg.toFixed(1) : "–" },
    { label: "Most practiced", value: top || "–" },
  ];
}

export default function Activities() {
  const [params, setParams] = useSearchParams();
  const trick = params.get("trick") || "";
  const [input, setInput] = useState(trick);
  const [deletingId, setDeletingId] = useState(null);

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchActivities() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/activities", { params: { trick: trick || undefined, limit: 100 } });

      setActivities(data.activities || []);
    } catch (error) {
      setError(errorMessage(error, "Failed to load your sessions."));
    } finally {
      setLoading(false);
    }
  }

  // fetch ulang setiap filter trick di URL berubah
  useEffect(() => {
    fetchActivities();
  }, [trick]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDelete(activity) {
    if (!window.confirm(`Delete your "${activity.trickName}" session?`)) return;
    setDeletingId(activity.id);
    try {
      await api.delete(`/activities/${activity.id}`);
      setActivities((list) => list.filter((a) => a.id !== activity.id));
      toast({ text: "Session deleted.", type: "success" });
    } catch (err) {
      toast({ text: errorMessage(err, "Couldn't delete the session."), type: "error" });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Page width="max-w-5xl">
      <PageHeader
        eyebrow="Training log"
        title="Sessions"
        description="Every session you log builds a picture of your progress."
        actions={
          <Button to="/activities/create">
            <Icon name="plus" className="size-4" /> Log session
          </Button>
        }
      />

      {!loading && !error && activities.length > 0 && (
        <Card className="mb-10 grid grid-cols-2 divide-line overflow-hidden md:grid-cols-4 md:divide-x">
          {summarize(activities).map((stat) => (
            <div key={stat.label} className="p-5 sm:p-6">
              <p className="eyebrow">{stat.label}</p>
              <p className="mt-2 truncate font-display text-4xl">
                {typeof stat.value === "number" ? <CountUp value={stat.value} /> : stat.value}
              </p>
            </div>
          ))}
        </Card>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setParams(input.trim() ? { trick: input.trim() } : {});
        }}
        className="relative mb-8"
      >
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-mute" />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Filter by trick…"
          aria-label="Filter by trick"
          className={`${controlClass} h-12 pr-24 pl-11`}
        />
        <Button type="submit" size="sm" variant="outline" className="absolute top-1/2 right-1.5 -translate-y-1/2">
          Filter
        </Button>
      </form>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-panel" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchActivities} />
      ) : activities.length === 0 ? (
        <EmptyState
          icon="activity"
          title={trick ? `No sessions for “${trick}”` : "No sessions yet"}
          description={trick ? "Try a different trick name." : "Log your first session to start tracking progress."}
          action={!trick && <Button to="/activities/create">Log your first session</Button>}
        />
      ) : (
        <ul className="space-y-3">
          {activities.map((a, i) => {
            const date = new Date(a.date);
            return (
              <Reveal as="li" key={a.id} delay={Math.min(i, 8) * 0.05}>
                <Card className="flex gap-5 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong sm:p-6">
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-panel-2 py-2 text-center">
                    <span className="text-[11px] font-semibold text-accent uppercase">
                      {date.toLocaleDateString(undefined, { month: "short" })}
                    </span>
                    <span className="font-display text-3xl">{date.getDate()}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="text-lg font-bold tracking-tight">{a.trickName}</h3>
                      <Stars value={a.rating} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">
                      <span>{formatDate(a.date, { weekday: "long", year: "numeric" })}</span>
                      {a.durationMinutes && (
                        <span className="flex items-center gap-1">
                          <Icon name="clock" className="size-3.5" /> {a.durationMinutes} min
                        </span>
                      )}
                      {a.Category?.name && <span>{capitalize(a.Category.name)}</span>}
                      {a.videoUrl && (
                        <a href={a.videoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-dim hover:text-accent">
                          <Icon name="play" className="size-3.5" /> Clip
                        </a>
                      )}
                    </div>
                    {a.notes && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-dim">{a.notes}</p>}
                  </div>

                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
                    <Link
                      to={`/activities/${a.id}/edit`}
                      aria-label={`Edit ${a.trickName}`}
                      className="flex size-9 items-center justify-center rounded-lg text-dim hover:bg-white/5 hover:text-fg"
                    >
                      <Icon name="edit" className="size-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(a)}
                      disabled={deletingId === a.id}
                      aria-label={`Delete ${a.trickName}`}
                      className="flex size-9 items-center justify-center rounded-lg text-dim hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                    >
                      <Icon name="trash" className="size-4" />
                    </button>
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
