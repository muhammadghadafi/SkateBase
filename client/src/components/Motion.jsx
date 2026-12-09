import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useScroll, useSpring } from "motion/react";

import { EASE } from "../helpers/motion";

/**
 * Headline that slides up word by word from behind a mask.
 * lines: array of strings or { text, className } objects, one per line.
 */
export function SplitText({ lines, className = "", delay = 0, inView = false, as = "h1" }) {
  const Tag = motion[as];
  let wordIndex = 0;
  const trigger = inView ? { whileInView: "show", viewport: { once: true, margin: "-10% 0px" } } : { animate: "show" };

  return (
    <Tag className={className} initial="hidden" {...trigger} aria-label={lines.map((l) => l.text ?? l).join(" ")}>
      {lines.map((line, li) => {
        const { text, className: lineClass = "" } = typeof line === "string" ? { text: line } : line;
        return (
          <span key={li} className={`block ${lineClass}`} aria-hidden="true">
            {text.split(" ").map((word, wi) => {
              const i = wordIndex++;
              return (
                <span key={wi} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <motion.span
                    className="inline-block"
                    variants={{
                      hidden: { y: "110%", rotate: 4 },
                      show: { y: "0%", rotate: 0, transition: { duration: 0.9, ease: EASE, delay: delay + i * 0.07 } },
                    }}
                  >
                    {word}
                    {" "}
                  </motion.span>
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}

/** Fades and lifts its children into place when scrolled into view. */
export function Reveal({ children, delay = 0, y = 24, className = "", as = "div", ...props }) {
  const Tag = motion[as];
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.7, ease: EASE, delay }}
      className={className}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** Number that counts up the first time it becomes visible. */
export function CountUp({ value, suffix = "", className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || typeof value !== "number") return;
    const controls = animate(0, value, { duration: 1.6, ease: EASE, onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {typeof value === "number" ? display : value}
      {suffix}
    </span>
  );
}

/** Pulls its child slightly toward the pointer while hovered. */
export function Magnetic({ children, strength = 0.3, className = "" }) {
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 200, damping: 15 });
  const y = useSpring(0, { stiffness: 200, damping: 15 });

  function onMove(e) {
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left - rect.width / 2) * strength);
    y.set((e.clientY - rect.top - rect.height / 2) * strength);
  }

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onMouseMove={onMove}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** Thin accent bar at the top of the page showing scroll progress. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return <motion.div style={{ scaleX }} className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-accent" />;
}
