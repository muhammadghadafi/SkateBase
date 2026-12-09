import { Suspense, useEffect } from "react";
import { useLocation, useOutlet } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import useAuth from "../stores/useAuth";
import useFavorites from "../stores/useFavorites";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { EASE } from "../helpers/motion";

// Layout utama: Navbar + halaman (dengan transisi) + Footer
export default function BaseLayout() {
  const token = useAuth((state) => state.token);
  const fetchFavorites = useFavorites((state) => state.fetchFavorites);
  const { pathname } = useLocation();
  const outlet = useOutlet();

  // Load spot & tutorial yang disimpan sekali per sesi, supaya semua tombol hati akurat
  useEffect(() => {
    if (token) fetchFavorites();
  }, [token, fetchFavorites]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Halaman lama fade out, scroll ke atas, lalu halaman baru fade in */}
        <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <Suspense fallback={<div className="h-[60vh]" />}>{outlet}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      {pathname !== "/coach" && pathname !== "/crew" && <Footer />}
    </div>
  );
}
