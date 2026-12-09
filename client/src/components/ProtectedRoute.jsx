import { Navigate, Outlet, useLocation } from "react-router";
import useAuthStore from "@/store/authStore";

/** Sends signed-out visitors to /login and brings them back afterwards. */
export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => Boolean(s.token));
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
