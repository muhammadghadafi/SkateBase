import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation, useOutlet } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import useAuthStore from "@/store/authStore";
import useFavoriteStore from "@/store/favoriteStore";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ScrollProgress } from "@/components/Motion";
import { EASE } from "@/lib/motion";
import Home from "@/views/Home";
import SpotList from "@/views/SpotList";
import SpotDetail from "@/views/SpotDetail";
import SpotEditor from "@/views/SpotEditor";
import Tutorials from "@/views/Tutorials";
import TutorialDetail from "@/views/TutorialDetail";
import Favorites from "@/views/Favorites";
import Activities from "@/views/Activities";
import ActivityEditor from "@/views/ActivityEditor";
import Profile from "@/views/Profile";
import Login from "@/views/Login";
import Register from "@/views/Register";
import NotFound from "@/views/NotFound";

// Loaded on demand: it pulls in the markdown renderer.
const AICoach = lazy(() => import("@/views/AICoach"));

function Layout() {
  const token = useAuthStore((s) => s.token);
  const { pathname } = useLocation();
  const outlet = useOutlet();

  // Load saved spots/tutorials once per session so every heart button is accurate.
  useEffect(() => {
    if (token) useFavoriteStore.getState().fetchFavorites();
  }, [token]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Each route fades out, the page scrolls to top, then the next route fades in. */}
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
      {pathname !== "/coach" && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollProgress />
      <div className="grain" aria-hidden="true" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/spots" element={<SpotList />} />
          <Route path="/spots/:id" element={<SpotDetail />} />
          <Route path="/tutorials" element={<Tutorials />} />
          <Route path="/tutorials/:videoId" element={<TutorialDetail />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/spots/create" element={<SpotEditor />} />
            <Route path="/spots/:id/edit" element={<SpotEditor />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/activities/create" element={<ActivityEditor />} />
            <Route path="/activities/:id/edit" element={<ActivityEditor />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/coach" element={<AICoach />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
