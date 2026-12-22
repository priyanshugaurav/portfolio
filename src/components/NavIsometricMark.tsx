import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { playMetalClick } from "./metal-click";
import { Tooltip } from "./Tooltip";
import { DinoLogoIcon } from "./DinoMascot";
import portfolioData from "../data/portfolioData.json";

export const NavIsometricMark: React.FC = () => {
  const ref = useRef<HTMLButtonElement>(null);
  const [isPressed, setIsPressed] = useState(false);
  const { personal } = portfolioData;

  // Mouse tilt tracking
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(mouseY, [0, 1], [14, -14]), {
    stiffness: 400,
    damping: 25,
  });
  const rotateY = useSpring(useTransform(mouseX, [0, 1], [-14, 14]), {
    stiffness: 400,
    damping: 25,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const handleClick = () => {
    setIsPressed(true);
    playMetalClick();
    setTimeout(() => setIsPressed(false), 180);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Tooltip content={personal.name} side="bottom">
      <motion.button
        ref={ref}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        animate={{
          scale: isPressed ? 0.9 : 1,
        }}
        transition={{ type: "spring", stiffness: 500, damping: 25 }}
        className="relative px-2.5 py-1.5 rounded-xl flex items-center justify-center cursor-pointer select-none group focus:outline-none transition-all duration-200"
        aria-label={`${personal.name} brandmark (click for sound)`}
      >
        {/* Subtle background glow on hover */}
        <div className="absolute inset-0 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 opacity-0 group-hover:opacity-100 transition-opacity duration-200 border border-zinc-200/60 dark:border-zinc-700/60" />

        {/* Cute Pixel-Art Dino Mascot Logo */}
        <DinoLogoIcon className="relative h-7 w-auto transition-transform duration-200 group-hover:scale-110" />
      </motion.button>
    </Tooltip>
  );
};
