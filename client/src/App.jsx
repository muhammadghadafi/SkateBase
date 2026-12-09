import { lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { ScrollProgress } from "./components/Motion";
import ProtectedRoute from "./components/ProtectedRoute";
import BaseLayout from "./views/BaseLayout";
import Home from "./views/Home";
import SpotList from "./views/SpotList";
import SpotDetail from "./views/SpotDetail";
import SpotEditor from "./views/SpotEditor";
import Tutorials from "./views/Tutorials";
import TutorialDetail from "./views/TutorialDetail";
import Favorites from "./views/Favorites";
import Activities from "./views/Activities";
import ActivityEditor from "./views/ActivityEditor";
import CrewChat from "./views/CrewChat";
import Profile from "./views/Profile";
import Login from "./views/Login";
import Register from "./views/Register";
import NotFound from "./views/NotFound";

// Di-load saat dibutuhkan saja, karena membawa markdown renderer
const AICoach = lazy(() => import("./views/AICoach"));

export default function App() {
  return (
    <>
      <BrowserRouter>
        <ScrollProgress />
        <div className="grain" aria-hidden="true" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<BaseLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/spots" element={<SpotList />} />
            <Route path="/spots/:id" element={<SpotDetail />} />
            <Route path="/tutorials" element={<Tutorials />} />
            <Route path="/tutorials/:videoId" element={<TutorialDetail />} />

            {/* navguard: harus login */}
            <Route element={<ProtectedRoute />}>
              <Route path="/spots/create" element={<SpotEditor />} />
              <Route path="/spots/:id/edit" element={<SpotEditor />} />
              <Route path="/activities" element={<Activities />} />
              <Route path="/activities/create" element={<ActivityEditor />} />
              <Route path="/activities/:id/edit" element={<ActivityEditor />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/coach" element={<AICoach />} />
              <Route path="/crew" element={<CrewChat />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}
