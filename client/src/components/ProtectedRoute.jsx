import { Navigate, Outlet, useLocation } from "react-router";
import useAuth from "../stores/useAuth";

/** Sends signed-out visitors to /login and brings them back afterwards. */
export default function ProtectedRoute() {
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
