import { BrowserRouter, Routes, Route, Outlet } from "react-router";
import Home from "./views/Home";
import SpotList from "./views/SpotList";
import SpotDetail from "./views/SpotDetail";
import SpotCreate from "./views/SpotCreate";
import SpotEdit from "./views/SpotEdit";
import Favorites from "./views/Favorites";
import Activities from "./views/Activities";
import ActivityCreate from "./views/ActivityCreate";
import ActivityEdit from "./views/ActivityEdit";
import Tutorials from "./views/Tutorials";
import TutorialDetail from "./views/TutorialDetail";
import AIRecommendations from "./views/AIRecommendations";
import Login from "./views/Login";
import Register from "./views/Register";
import Profile from "./views/Profile";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

function Layout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
    </>
  );
}

function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          {/* Standalone (no navbar) */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Main layout with navbar */}
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />

            {/* Public */}
            <Route path="/spots" element={<SpotList />} />
            <Route path="/spots/:id" element={<SpotDetail />} />
            <Route path="/tutorials" element={<Tutorials />} />
            <Route path="/tutorials/:videoId" element={<TutorialDetail />} />

            {/* Protected */}
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/spots/create" element={<SpotCreate />} />
              <Route path="/spots/:id/edit" element={<SpotEdit />} />
              <Route path="/activities" element={<Activities />} />
              <Route path="/activities/create" element={<ActivityCreate />} />
              <Route path="/activities/:id/edit" element={<ActivityEdit />} />
              <Route path="/coach" element={<AIRecommendations />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;