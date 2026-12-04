import { Navigate, useLocation, Outlet } from "react-router";
import authStore from "@/store/authStore";

export default function ProtectedRoute() {
  const location = useLocation();

  if (!authStore.isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}