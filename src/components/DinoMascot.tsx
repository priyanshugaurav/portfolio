import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { playMetalClick } from "./metal-click";

const SPEECH_LINES = ["hi!", "rawr!", "boop", "hey!", "sup", "keep building"];

interface Spark {
  id: number;
  x: number;
  y: number;
  color: string;
}

export const DinoLogoIcon: React.FC<{ className?: string }> = ({
  className = "h-8 w-auto",
}) => (
  <img
    src="/images/dino-mascot.png"
    alt="Dino mascot logo"
    className={`object-contain select-none pointer-events-none ${className}`}
    draggable={false}
  />
);

export const DinoHeroArt: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [clickCount, setClickCount] = useState(0);
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [isJumping, setIsJumping] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const bubbleTimerRef = useRef<number | null>(null);
  const jumpTimerRef = useRef<number | null>(null);

  // Global cursor tracking so the mascot reacts as you move around the page
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 18 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 18 });

  const rotateY = useTransform(smoothX, [-1, 1], [-16, 16]);
  const rotateX = useTransform(smoothY, [-1, 1], [10, -10]);
  const shiftX = useTransform(smoothX, [-1, 1], [-6, 6]);
  const shiftY = useTransform(smoothY, [-1, 1], [-4, 4]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 360));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 300));
      mouseX.set(nx);
      mouseY.set(ny);
    };

    const handleLeave = () => {
      mouseX.set(0);
      mouseY.set(0);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handleLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handleLeave);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
    };
  }, [mouseX, mouseY]);

  const handleBoop = () => {
    playMetalClick();

    const nextCount = clickCount + 1;
    setClickCount(nextCount);
    setBubbleText(SPEECH_LINES[(nextCount - 1) % SPEECH_LINES.length]);

    setIsJumping(true);
    if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
    jumpTimerRef.current = window.setTimeout(() => setIsJumping(false), 420);

    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubbleText(null), 1500);

    // Spawn a tiny playful burst of sparks
    const now = Date.now();
    const newSparks: Spark[] = [
      { id: now + 1, x: -46, y: -38, color: "#f5a623" },
      { id: now + 2, x: 48, y: -32, color: "#8fd13b" },
      { id: now + 3, x: -24, y: -56, color: "#ffd166" },
      { id: now + 4, x: 28, y: -54, color: "#b6ea5c" },
    ];
    setSparks((prev) => [...prev.slice(-8), ...newSparks]);
    window.setTimeout(() => {
      const ids = new Set(newSparks.map((s) => s.id));
      setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
    }, 650);
  };

  return (
    <div
      ref={wrapperRef}
      className={`relative flex flex-col items-center justify-end select-none ${className}`}
      style={{ perspective: 600 }}
    >
      {/* Cute Speech Bubble on Click */}
      <div className="pointer-events-none absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 z-20 h-7 flex items-end">
        <AnimatePresence mode="wait">
          {bubbleText && (
            <motion.div
              key={`${clickCount}-${bubbleText}`}
              initial={{ opacity: 0, y: 6, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 450, damping: 22 }}
              className="relative px-2.5 py-0.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-mono text-[11px] font-medium whitespace-nowrap shadow-sm"
            >
              {bubbleText}
              <span
                aria-hidden="true"
                className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 rotate-45 bg-zinc-900 dark:bg-zinc-100"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sparkle Burst on Click */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
        <AnimatePresence>
          {sparks.map((sp) => (
            <motion.span
              key={sp.id}
              initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
              animate={{ opacity: 0, x: sp.x, y: sp.y, scale: 1.15, rotate: 90 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="absolute text-sm leading-none"
              style={{ color: sp.color }}
              aria-hidden="true"
            >
              ✦
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Interactive Dino Button */}
      <motion.button
        type="button"
        onClick={handleBoop}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          rotateX,
          rotateY,
          x: shiftX,
          y: shiftY,
          transformStyle: "preserve-3d",
        }}
        animate={
          isJumping
            ? {
                y: [0, -24, 0, -6, 0],
                scaleX: [1, 0.92, 1.08, 0.98, 1],
                scaleY: [1, 1.1, 0.9, 1.03, 1],
                rotate: [0, -6, 4, -2, 0],
              }
            : isHovered
            ? { scale: 1.05 }
            : { scale: 1 }
        }
        transition={
          isJumping
            ? { duration: 0.42, ease: "easeOut" }
            : { type: "spring", stiffness: 320, damping: 20 }
        }
        className="relative z-10 cursor-pointer focus:outline-none group"
        aria-label="Interact with the dino mascot"
        title="Click me"
      >
        <motion.img
          src="/images/dino-mascot.png"
          alt="Dino mascot"
          draggable={false}
          animate={
            isJumping
              ? { y: 0 }
              : {
                  y: [0, -3.5, 0],
                  rotate: [0, -1, 0, 1, 0],
                }
          }
          transition={{
            duration: 3.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="w-28 h-28 sm:w-40 sm:h-40 object-contain drop-shadow-[0_10px_20px_rgba(143,209,59,0.16)] dark:drop-shadow-[0_10px_24px_rgba(143,209,59,0.2)] transition-filter duration-200 group-hover:drop-shadow-[0_14px_26px_rgba(245,166,35,0.28)]"
        />
      </motion.button>

      {/* Dynamic Ground Shadow (shrinks during jump) */}
      <motion.div
        aria-hidden="true"
        animate={
          isJumping
            ? { scaleX: [1, 0.65, 1.08, 0.92, 1], opacity: [0.35, 0.16, 0.4, 0.28, 0.35] }
            : { scaleX: [1, 0.92, 1], opacity: [0.3, 0.22, 0.3] }
        }
        transition={
          isJumping
            ? { duration: 0.42, ease: "easeOut" }
            : { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
        }
        className="mt-1 h-2 w-20 sm:w-28 rounded-full bg-zinc-400/50 dark:bg-black/70 blur-[3px]"
      />
    </div>
  );
};
