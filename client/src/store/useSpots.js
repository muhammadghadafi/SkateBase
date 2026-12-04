import { useContext } from "react";
import { SpotsContext } from "./SpotsContext";

export function useSpots() {
  const ctx = useContext(SpotsContext);
  if (!ctx) throw new Error("useSpots must be used within SpotsProvider");
  return ctx;
}