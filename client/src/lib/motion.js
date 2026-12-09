/** onMouseMove handler for `.spotlight` elements: moves the glow to the pointer. */
export function trackSpotlight(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

/** Shared easing curve: quick start, long soft landing. */
export const EASE = [0.2, 0.75, 0.2, 1];
