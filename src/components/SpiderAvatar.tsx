import React, { useRef, useEffect, useCallback, useState } from "react";
import { SPIDER_PIXELS, type SpiderPixel } from "../data/spidermanData";

interface PixelParticle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  g: number;
  b: number;
  gray: number;
  size: number;
  isEye: boolean;
  isTendril: boolean;
  dripFactor: number;
}

interface FloatingEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
  alpha: number;
}

interface SpiderAvatarProps {
  className?: string;
}

export const SpiderAvatar: React.FC<SpiderAvatarProps> = ({ className = "" }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Mutable animation state inside ref for silky-smooth 60fps
  const stateRef = useRef({
    particles: [] as PixelParticle[],
    embers: [] as FloatingEmber[],
    mouse: { x: -1000, y: -1000, active: false },
    shockwaves: [] as Shockwave[],
    isInView: true,
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    colorProgress: 0, // 0 = B&W Noir, 1 = Full Vibrant Color
    targetColorProgress: 0,
  });

  // Update target color on hover state
  useEffect(() => {
    stateRef.current.targetColorProgress = isHovered ? 1 : 0;
  }, [isHovered]);

  // Initialize and run Canvas Pixel Simulation
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const setupDimensions = () => {
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w === 0 || h === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      stateRef.current.width = w;
      stateRef.current.height = h;
      stateRef.current.dpr = dpr;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      // Scale Spider-Man Pixel Grid (56 cols x 80 rows)
      const gridW = 56;
      const gridH = 80;
      const fitScale = Math.min((w * 0.92) / gridW, (h * 0.90) / gridH);
      const offsetX = (w - gridW * fitScale) / 2;
      const offsetY = (h - gridH * fitScale) / 2;
      const tileSize = Math.max(1, fitScale * 0.96);

      // 1. Initialize particles with B&W luminance calculation
      stateRef.current.particles = SPIDER_PIXELS.map((p: SpiderPixel) => {
        const hx = p.col * fitScale + offsetX;
        const hy = p.row * fitScale + offsetY;

        // Tendrils at the bottom have higher organic sway factor
        const dripFactor = Math.max(0, (p.row - 48) / 32);

        // Standard perceived luminance for B&W
        let gray = Math.round(0.299 * p.r + 0.587 * p.g + 0.114 * p.b);
        if (!p.isEye && gray > 60 && gray < 180) {
          gray = Math.round(gray * 0.92);
        }

        return {
          homeX: hx,
          homeY: hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          r: p.r,
          g: p.g,
          b: p.b,
          gray,
          size: tileSize,
          isEye: p.isEye,
          isTendril: p.isTendril,
          dripFactor,
        };
      });

      // 2. Initialize Ambient Floating Embers (gives continuous atmospheric life)
      const emberColors = [
        "rgba(225, 29, 72, ",  // Crimson
        "rgba(244, 63, 94, ",  // Rose
        "rgba(245, 158, 11, ", // Amber
        "rgba(56, 189, 248, ", // Ice-cyan
      ];

      const newEmbers: FloatingEmber[] = [];
      for (let i = 0; i < 16; i++) {
        newEmbers.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.3,
          vy: -0.2 - Math.random() * 0.35, // Slowly float upward
          size: 1.2 + Math.random() * 1.5,
          alpha: 0.2 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2,
          color: emberColors[i % emberColors.length],
        });
      }
      stateRef.current.embers = newEmbers;
    };

    setupDimensions();

    const resizeObserver = new ResizeObserver(() => {
      setupDimensions();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      stateRef.current.isInView = entry.isIntersecting;
    }, { threshold: 0.05 });
    intersectionObserver.observe(container);

    // Main 60fps render and physics loop
    let lastTime = performance.now();

    const renderLoop = (now: number) => {
      animId = requestAnimationFrame(renderLoop);

      if (!stateRef.current.isInView) return;

      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;
      stateRef.current.time += dt;

      const { width: w, height: h, dpr, mouse, particles, embers, shockwaves, time, targetColorProgress } = stateRef.current;
      if (w === 0 || h === 0 || particles.length === 0) return;

      // Smooth color transition (B&W Noir <-> Full Color)
      stateRef.current.colorProgress += (targetColorProgress - stateRef.current.colorProgress) * 0.09;
      const colorProgress = stateRef.current.colorProgress;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Ambient Background Radial Glow (Noir Slate -> Crimson on hover)
      const isDark = document.documentElement.classList.contains("dark");
      const baseGlowR = isDark ? 212 : 120;
      const baseGlowG = isDark ? 212 : 120;
      const baseGlowB = isDark ? 216 : 130;
      const glowR = Math.round(baseGlowR * (1 - colorProgress) + 225 * colorProgress);
      const glowG = Math.round(baseGlowG * (1 - colorProgress) + 29 * colorProgress);
      const glowB = Math.round(baseGlowB * (1 - colorProgress) + 72 * colorProgress);
      const glowAlpha = (isDark ? 0.065 : 0.04) + colorProgress * 0.16;

      const ambientGlow = ctx.createRadialGradient(w / 2, h / 2 - 4, 6, w / 2, h / 2 - 4, Math.min(w, h) * 0.72);
      ambientGlow.addColorStop(0, `rgba(${glowR}, ${glowG}, ${glowB}, ${glowAlpha})`);
      ambientGlow.addColorStop(0.55, `rgba(${glowR}, ${glowG}, ${glowB}, ${glowAlpha * 0.25})`);
      ambientGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = ambientGlow;
      ctx.fillRect(0, 0, w, h);

      // 2. Continuous Idle Motion Calculations (Breathing & Organic Sway)
      // Whole body natural sine float & breathing
      const breathY = Math.sin(time * 1.8) * 2.0;
      const swayX = Math.cos(time * 0.9) * 1.0;

      // 3. Update & Render Ambient Floating Pixel Embers
      for (let i = 0; i < embers.length; i++) {
        const emb = embers[i];
        emb.y += emb.vy;
        emb.x += emb.vx + Math.sin(time * 1.5 + emb.phase) * 0.25;

        // Wrap around when floating above top
        if (emb.y < -5) {
          emb.y = h + 5;
          emb.x = Math.random() * w;
        }

        // Render ember (neutral monochrome in Noir state, colored on hover)
        if (colorProgress < 0.15) {
          const monoAlpha = emb.alpha * 0.22;
          ctx.fillStyle = isDark
            ? `rgba(212, 212, 216, ${monoAlpha})`
            : `rgba(82, 82, 91, ${monoAlpha})`;
        } else {
          const currentAlpha = emb.alpha * (0.25 + colorProgress * 0.75);
          ctx.fillStyle = `${emb.color}${currentAlpha})`;
        }
        ctx.fillRect(emb.x - emb.size / 2, emb.y - emb.size / 2, emb.size, emb.size);
      }

      // 4. Shockwaves
      for (let sIdx = shockwaves.length - 1; sIdx >= 0; sIdx--) {
        const sw = shockwaves[sIdx];
        sw.radius += 260 * dt;
        sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);

        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${sw.alpha * 0.65})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (sw.radius >= sw.maxRadius) {
          shockwaves.splice(sIdx, 1);
        }
      }

      // 5. Spider-Silk Tension Filaments Connecting Cursor to Pixels
      const hoverRadius = Math.min(w, h) * 0.32;

      if (mouse.active) {
        let connected = 0;
        for (let i = 0; i < particles.length && connected < 4; i += 6) {
          const p = particles[i];
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius * 0.85) {
            connected++;
            const opacity = (1 - dist / (hoverRadius * 0.85)) * (0.25 + colorProgress * 0.35);
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            const midX = (mouse.x + p.x) / 2;
            const midY = (mouse.y + p.y) / 2 + dist * 0.05;
            ctx.quadraticCurveTo(midX, midY, p.x, p.y);
            ctx.strokeStyle = `rgba(244, 63, 94, ${opacity})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      // 6. Particle Physics Loop & Rendering
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Idle Motion: Breathing + Sway + Dissolving Tendril Drips
        const tendrilDrip = Math.sin(time * 2.2 + p.homeX * 0.05) * p.dripFactor * 3.2;

        let targetX = p.homeX + swayX;
        let targetY = p.homeY + breathY + tendrilDrip;

        // Mouse Repulsion Force
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius && dist > 0.01) {
            const factor = 1 - dist / hoverRadius;
            const force = factor * factor * 2.8;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        // Apply Shockwaves
        for (let sIdx = 0; sIdx < shockwaves.length; sIdx++) {
          const sw = shockwaves[sIdx];
          const sdx = p.x - sw.x;
          const sdy = p.y - sw.y;
          const sdist = Math.hypot(sdx, sdy);
          const diff = Math.abs(sdist - sw.radius);

          if (diff < 18 && sdist > 0.1) {
            const impulse = (1 - diff / 18) * 4.0 * sw.alpha;
            p.vx += (sdx / sdist) * impulse;
            p.vy += (sdy / sdist) * impulse;
          }
        }

        // Critically damped spring return (crisp, snappy, never flies away)
        p.vx += (targetX - p.x) * 0.15;
        p.vy += (targetY - p.y) * 0.15;
        p.vx *= 0.78;
        p.vy *= 0.78;

        p.vx = Math.max(-5.5, Math.min(5.5, p.vx));
        p.vy = Math.max(-5.5, Math.min(5.5, p.vy));

        p.x += p.vx;
        p.y += p.vy;

        // Color Interpolation (B&W Noir <-> Full Color)
        const currentR = Math.round(p.gray * (1 - colorProgress) + p.r * colorProgress);
        const currentG = Math.round(p.gray * (1 - colorProgress) + p.g * colorProgress);
        const currentB = Math.round(p.gray * (1 - colorProgress) + p.b * colorProgress);

        ctx.fillStyle = `rgb(${currentR}, ${currentG}, ${currentB})`;

        // Luminous cyan specular glow on eyes (blooms when hovered with subtle pulse)
        if (p.isEye && p.r > 200 && p.g > 200 && colorProgress > 0.08) {
          const eyePulse = 0.85 + 0.15 * Math.sin(time * 3);
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 4.2 * colorProgress * eyePulse;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          ctx.shadowBlur = 0;
        } else {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }

      ctx.restore();
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    };
  }, []);

  // Mouse Move Event Handler
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    stateRef.current.mouse.x = e.clientX - rect.left;
    stateRef.current.mouse.y = e.clientY - rect.top;
    stateRef.current.mouse.active = true;
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    stateRef.current.mouse.active = false;
    stateRef.current.mouse.x = -1000;
    stateRef.current.mouse.y = -1000;
    setIsHovered(false);
  }, []);

  // Touch Move Event Handler
  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!e.touches[0]) return;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    stateRef.current.mouse.x = e.touches[0].clientX - rect.left;
    stateRef.current.mouse.y = e.touches[0].clientY - rect.top;
    stateRef.current.mouse.active = true;
    setIsHovered(true);
  }, []);

  const handleTouchEnd = useCallback(() => {
    stateRef.current.mouse.active = false;
    stateRef.current.mouse.x = -1000;
    stateRef.current.mouse.y = -1000;
    setIsHovered(false);
  }, []);

  // Click Handler: Shockwave Pulse
  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    stateRef.current.shockwaves.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      radius: 6,
      maxRadius: Math.max(rect.width, rect.height) * 0.75,
      strength: 12,
      alpha: 1,
    });
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={handleClick}
      className={`relative shrink-0 w-24 h-28 sm:w-36 sm:h-44 bg-transparent cursor-crosshair select-none group ${className}`}
      title="Interactive Spider-Man Pixel Art — hover for color, click for pulse"
    >
      {/* Minimal Precision Corner Reticles */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-zinc-300/80 dark:border-zinc-700/80 group-hover:border-rose-500/70 transition-colors duration-300" />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-zinc-300/80 dark:border-zinc-700/80 group-hover:border-rose-500/70 transition-colors duration-300" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-zinc-300/80 dark:border-zinc-700/80 group-hover:border-rose-500/70 transition-colors duration-300" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-zinc-300/80 dark:border-zinc-700/80 group-hover:border-rose-500/70 transition-colors duration-300" />

      {/* Interactive Simulation Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block w-full h-full"
      />
    </div>
  );
};
