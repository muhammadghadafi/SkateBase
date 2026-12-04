import { useEffect, useState } from "react";
import { Link } from "react-router";
import authStore from "@/store/authStore";
import { useSpots } from "@/store/useSpots";
import Icon from "@/components/Icon";
import Button from "@/components/Button";
import SpotCard from "@/components/SpotCard";

export default function SpotList() {
  const {
    spots,
    loading,
    error,
    fetchSpots,
    categories: ctxCategories,
    fetchCategories,
  } = useSpots();

  const [categories, setCategories] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});
  const [reloadKey, setReloadKey] = useState(0);

  const user = authStore.getUser();
  const isAuthenticated = authStore.isAuthenticated();

  useEffect(() => {
    fetchCategories().then((c) => setCategories(c || ctxCategories));
  }, [fetchCategories, ctxCategories]);

  useEffect(() => {
    (async () => {
      const data = await fetchSpots({
        search: search || undefined,
        categoryId: categoryId || undefined,
        page,
        limit: 12,
      });

      if (data) {
        setMeta({
          totalPages: data.totalPages || 1,
          totalSpots: data.totalSpots || 0,
          currentPage: data.currentPage || 1,
        });
      }
    })();
  }, [search, categoryId, page, reloadKey, fetchSpots]);

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleCategoryChange(e) {
    const value = e.target.value;

    if (value === "") {
      setSearchInput("");
      setSearch("");
      setCategoryId("");
      setPage(1);
      return;
    }

    setCategoryId(value);
    setPage(1);
  }

  const totalPages = meta.totalPages || 1;

  return (
    <div className="min-h-screen bg-[#17232e]">
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Page heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h1 className="font-display text-4xl font-bold text-slate-100">
            Skate Spots
          </h1>

          {isAuthenticated && (
            <Link to="/spots/create" className="self-start md:self-center">
              <Button>+ Add a Spot</Button>
            </Link>
          )}
        </div>

        {/* Search and category filter */}
        <div className="mb-8 rounded-xl border border-slate-700/60 bg-[#10191f] p-5 shadow-sm sm:p-7">
          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_180px]"
          >
            {/* Search input */}
            <div className="flex min-w-0 flex-col gap-2">
              <label
                htmlFor="spot-search"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Search
              </label>

              <input
                id="spot-search"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Spot name, city..."
                className="h-[52px] w-full rounded-xl border border-slate-700/70 bg-[#17232e] px-5 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-500 hover:border-slate-500 focus:!border-slate-400 focus:!outline-none focus:!ring-0 focus:!shadow-none"
                style={{
                  outline: "none",
                  boxShadow: "none",
                }}
              />
            </div>

            {/* Category dropdown */}
            <div className="flex min-w-0 flex-col gap-2">
              <label
                htmlFor="spot-category"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Category
              </label>

              <div className="relative">
                <select
                  id="spot-category"
                  value={categoryId}
                  onChange={handleCategoryChange}
                  className="h-[52px] w-full cursor-pointer appearance-none rounded-xl border border-slate-700/70 bg-[#17232e] px-5 pr-12 text-sm text-slate-100 outline-none transition-colors hover:border-slate-500 focus:!border-slate-400 focus:!outline-none focus:!ring-0 focus:!shadow-none"
                  style={{
                    outline: "none",
                    boxShadow: "none",
                    accentColor: "#94a3b8",
                    colorScheme: "dark",
                  }}
                >
                  <option value="">All categories</option>

                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name
                        ? c.name.charAt(0).toUpperCase() + c.name.slice(1)
                        : c.name}
                    </option>
                  ))}
                </select>

                <div
                  className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-300"
                  aria-hidden="true"
                >
                  <Icon name="chevronDown" className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Search button */}
            <button
              type="submit"
              className="h-[52px] w-full rounded-xl border border-slate-300/30 bg-slate-200 px-5 text-sm font-bold text-[#17232e] transition-colors duration-200 hover:border-white hover:bg-white focus:!outline-none focus:!ring-0 active:scale-[0.98]"
              style={{
                outline: "none",
              }}
            >
              Search
            </button>
          </form>
        </div>

        {/* Results */}
        {error ? (
          <div className="rounded-xl border border-slate-700/60 bg-[#10191f] p-6 py-20 text-center">
            <p className="mb-4 text-slate-400">{error}</p>

            <Button
              variant="outline"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {loading ? (
                <div className="col-span-3 h-[320px] animate-pulse rounded-2xl border border-slate-700/60 bg-[#10191f]" />
              ) : spots.length === 0 ? (
                <div className="col-span-3 rounded-xl border border-slate-700/60 bg-[#10191f] p-6 py-20 text-center">
                  <p className="text-slate-400">No spots found.</p>
                </div>
              ) : (
                spots.map((spot) => (
                  <SpotCard
                    key={spot.id}
                    spot={spot}
                    currentUserId={user?.id}
                  />
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="mt-10 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1 || loading}
                  >
                    <Icon name="chevronLeft" className="h-4 w-4" />
                    Prev
                  </Button>

                  {Array.from(
                    { length: totalPages },
                    (_, i) => i + 1
                  ).map((n) => (
                    <Button
                      key={n}
                      variant={n === page ? "primary" : "outline"}
                      onClick={() => setPage(n)}
                      disabled={loading}
                      className="w-9"
                    >
                      {n}
                    </Button>
                  ))}

                  <Button
                    variant="outline"
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages || loading}
                  >
                    Next
                    <Icon name="chevronRight" className="h-4 w-4" />
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}