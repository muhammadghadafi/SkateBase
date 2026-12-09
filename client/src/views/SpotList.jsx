import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import useAuth from "../stores/useAuth";
import useSpots from "../stores/useSpots";
import { socket } from "../socket/socket";
import { capitalize } from "../helpers/helpers";
import Button from "../components/Button";
import Icon from "../components/Icon";
import SpotCard from "../components/SpotCard";
import Chip from "../components/Chip";
import { controlClass } from "../components/Field";
import { EmptyState, ErrorState, Page, PageHeader, SkeletonGrid } from "../components/Page";

const PAGE_SIZE = 12;

export default function SpotList() {
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const { spots, totalSpots, totalPages, loading, error, categories, fetchSpots, fetchCategories } = useSpots();

  // Filters live in the URL so results are shareable and survive the back button.
  const [params, setParams] = useSearchParams();
  const search = params.get("q") || "";
  const categoryId = params.get("category") || "";
  const page = Number(params.get("page")) || 1;
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchSpots({ search: search || undefined, categoryId: categoryId || undefined, page, limit: PAGE_SIZE });
  }, [search, categoryId, page, fetchSpots]);

  // realtime: ada spot baru -> fetch ulang list dengan filter yang sama
  useEffect(() => {
    function handleSpotCreated() {
      fetchSpots({ search: search || undefined, categoryId: categoryId || undefined, page, limit: PAGE_SIZE });
    }

    socket.on("spot:created", handleSpotCreated);

    return () => {
      socket.off("spot:created", handleSpotCreated);
    };
  }, [search, categoryId, page, fetchSpots]);

  function update(changes) {
    const next = { q: search, category: categoryId, page: 1, ...changes };
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v && v !== 1)));
  }

  const retry = () => fetchSpots({ search, categoryId, page, limit: PAGE_SIZE });
  const filtered = Boolean(search || categoryId);

  return (
    <Page>
      <PageHeader
        eyebrow={loading ? "Loading…" : `${totalSpots} spot${totalSpots === 1 ? "" : "s"}`}
        title="Skate spots"
        description="Parks, plazas, and street spots shared by the community."
        actions={
          isAuthenticated && (
            <Button to="/spots/create">
              <Icon name="plus" className="size-4" /> Add a spot
            </Button>
          )
        }
      />

      <div className="mb-10 flex flex-col gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: searchInput.trim() });
          }}
          className="relative"
        >
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, city, or description…"
            aria-label="Search spots"
            className={`${controlClass} h-13 pr-28 pl-11 text-base`}
          />
          <Button type="submit" size="sm" className="absolute top-1/2 right-2 -translate-y-1/2">
            Search
          </Button>
        </form>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
          {[{ id: "", name: "all" }, ...categories].map((c) => {
            const active = String(c.id) === categoryId;
            return (
              <Chip key={c.id || "all"} group="category" active={active} onClick={() => update({ category: c.id })}>
                {capitalize(c.name)}
              </Chip>
            );
          })}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading ? (
        <SkeletonGrid />
      ) : spots.length === 0 ? (
        <EmptyState
          icon="mapPin"
          title={filtered ? "No spots match" : "No spots yet"}
          description={filtered ? "Try another keyword or category." : "Be the first to put a spot on the map."}
          action={
            filtered && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setParams({});
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {spots.map((spot, i) => (
            <SpotCard key={spot.id} spot={spot} index={i} />
          ))}
        </div>
      )}

      {totalPages > 1 && !error && (
        <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pagination">
          <Button variant="outline" size="icon" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => update({ page: page - 1 })}>
            <Icon name="chevronLeft" className="size-4" />
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <Button
              key={n}
              size="icon"
              variant={n === page ? "light" : "ghost"}
              aria-current={n === page ? "page" : undefined}
              disabled={loading}
              onClick={() => update({ page: n })}
            >
              {n}
            </Button>
          ))}
          <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= totalPages || loading} onClick={() => update({ page: page + 1 })}>
            <Icon name="chevronRight" className="size-4" />
          </Button>
        </nav>
      )}
    </Page>
  );
}
