import { motion } from "motion/react";
import Button from "../components/Button";
import { Reveal, SplitText } from "../components/Motion";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-32 text-center">
      <motion.p
        initial={{ rotate: -20, scale: 0.6, opacity: 0 }}
        animate={{ rotate: [-20, 8, -4, 0], scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="font-display text-[11rem] leading-none text-accent"
      >
        404
      </motion.p>
      <SplitText lines={["Bailed on that one"]} delay={0.3} className="mt-4 font-display text-5xl" />
      <Reveal delay={0.5}>
        <p className="mt-3 text-dim">The page you're looking for doesn't exist or has moved.</p>
        <Button to="/" className="mt-8">
          Back home
        </Button>
      </Reveal>
    </div>
  );
}
