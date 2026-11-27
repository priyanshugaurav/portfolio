import React, { useRef, useEffect, useState, useCallback } from "react";
import { SPIDERMAN_BEADS } from "../data/spidermanData";

type InteractionMode = "repel" | "vortex" | "web";

interface Particle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  g: number;
  b: number;
  size: number;
  mass: number;
  dripFactor: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
  alpha: number;
}

export const SpiderCover: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [mode, setMode] = useState<InteractionMode>("repel");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50 });
  const [isHovered, setIsHovered] = useState(false);
  const [beadCount] = useState(SPIDERMAN_BEADS.length);

  // Mutable animation state inside ref to ensure silky smooth 60fps
  const stateRef = useRef({
    particles: [] as Particle[],
    mouse: { x: -1000, y: -1000, active: false, px: -1000, py: -1000 },
    shockwaves: [] as Shockwave[],
    isInView: true,
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    mode: "repel" as InteractionMode,
  });

  // Sync mode to ref
  useEffect(() => {
    stateRef.current.mode = mode;
  }, [mode]);

  // Initialize and run Canvas Particle Simulation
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      stateRef.current.width = w;
      stateRef.current.height = h;
      stateRef.current.dpr = dpr;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      // Scale Spider-Man Perler bead grid to fit nicely inside canvas
      // Aspect ratio of the original grid: width 56, height 81 (~0.69)
      const gridW = 56;
      const gridH = 81;
      const fitScale = Math.min((w * 0.88) / gridW, (h * 0.88) / gridH);
      const offsetX = (w - gridW * fitScale) / 2;
      const offsetY = (h - gridH * fitScale) / 2 + 2;
      const beadSize = fitScale * 0.46;

      // Initialize / map beads
      stateRef.current.particles = SPIDERMAN_BEADS.map(([nx, ny, r, g, b]) => {
        const hx = nx * gridW * fitScale + offsetX;
        const hy = ny * gridH * fitScale + offsetY;

        // Tendrils at the bottom have a higher drip factor
        const dripFactor = Math.max(0, (ny - 0.55) / 0.45);

        return {
          homeX: hx,
          homeY: hy,
          x: hx + (Math.random() - 0.5) * 6,
          y: hy + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          r,
          g,
          b,
          size: beadSize,
          mass: 0.8 + Math.random() * 0.4,
          dripFactor,
        };
      });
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

      const { width: w, height: h, dpr, mouse, particles, shockwaves, time } = stateRef.current;
      const currentMode = stateRef.current.mode;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Ambient Background Glow Behind Spider-Man
      const ambientGlow = ctx.createRadialGradient(w / 2, h / 2 - 10, 20, w / 2, h / 2 - 10, Math.min(w, h) * 0.65);
      ambientGlow.addColorStop(0, "rgba(225, 29, 72, 0.16)");
      ambientGlow.addColorStop(0.5, "rgba(225, 29, 72, 0.04)");
      ambientGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = ambientGlow;
      ctx.fillRect(0, 0, w, h);

      // 2. Update Shockwaves
      for (let sIdx = shockwaves.length - 1; sIdx >= 0; sIdx--) {
        const sw = shockwaves[sIdx];
        sw.radius += 380 * dt;
        sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);

        // Draw visual shockwave ring
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${sw.alpha * 0.6})`;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#e11d48";
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (sw.radius >= sw.maxRadius) {
          shockwaves.splice(sIdx, 1);
        }
      }

      // 3. Spider-Web Strands to Nearest Beads (Web Mode or Active Repel)
      const closeBeads: Array<{ x: number; y: number; dist: number }> = [];
      const hoverRadius = Math.min(w, h) * 0.38;

      if (mouse.active) {
        // Collect beads near cursor
        for (let i = 0; i < particles.length; i += 2) {
          const p = particles[i];
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < hoverRadius * hoverRadius) {
            closeBeads.push({ x: p.x, y: p.y, dist: Math.sqrt(distSq) });
          }
        }

        // Sort and connect 5 closest with spider-web tension lines
        closeBeads.sort((a, b) => a.dist - b.dist);
        const webCount = Math.min(closeBeads.length, currentMode === "web" ? 10 : 5);

        for (let wi = 0; wi < webCount; wi++) {
          const target = closeBeads[wi];
          const opacity = Math.max(0, (1 - target.dist / hoverRadius) * 0.7);

          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          // Subtle quadratic curve for organic web sag
          const midX = (mouse.x + target.x) / 2;
          const midY = (mouse.y + target.y) / 2 + (target.dist * 0.08);
          ctx.quadraticCurveTo(midX, midY, target.x, target.y);
          ctx.strokeStyle = `rgba(244, 63, 94, ${opacity})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // 4. Update Particle Physics and Draw Beads
      const springK = 85; // Spring force stiffness
      const damping = 0.88; // Velocity decay

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Idle organic sway / breathing effect on tendrils
        const idleOffsetY = Math.sin(time * 2.2 + p.homeX * 0.03) * p.dripFactor * 5;
        const targetX = p.homeX;
        const targetY = p.homeY + idleOffsetY;

        // Interaction Forces
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius && dist > 0.001) {
            const factor = 1 - dist / hoverRadius;

            if (currentMode === "repel") {
              // Elastic repulsion
              const force = factor * factor * 550;
              p.vx += (dx / dist) * force * dt;
              p.vy += (dy / dist) * force * dt;
            } else if (currentMode === "vortex") {
              // Swirling vortex around cursor
              const tangentX = -dy / dist;
              const tangentY = dx / dist;
              const vortexForce = factor * 420;
              const pullForce = (dist - hoverRadius * 0.4) * 4;

              p.vx += (tangentX * vortexForce - (dx / dist) * pullForce) * dt;
              p.vy += (tangentY * vortexForce - (dy / dist) * pullForce) * dt;
            } else if (currentMode === "web") {
              // Elastic pull towards cursor
              const pull = factor * 280;
              p.vx -= (dx / dist) * pull * dt;
              p.vy -= (dy / dist) * pull * dt;
            }
          }
        }

        // Apply Shockwave impulses
        for (let sIdx = 0; sIdx < shockwaves.length; sIdx++) {
          const sw = shockwaves[sIdx];
          const sdx = p.x - sw.x;
          const sdy = p.y - sw.y;
          const sdist = Math.hypot(sdx, sdy);
          const diff = Math.abs(sdist - sw.radius);

          if (diff < 32 && sdist > 0.1) {
            const impulse = (1 - diff / 32) * sw.strength * sw.alpha;
            p.vx += (sdx / sdist) * impulse;
            p.vy += (sdy / sdist) * impulse;
          }
        }

        // Spring force returning particle to resting position
        const toHomeX = targetX - p.x;
        const toHomeY = targetY - p.y;
        p.vx += toHomeX * springK * dt;
        p.vy += toHomeY * springK * dt;

        // Apply damping
        p.vx *= damping;
        p.vy *= damping;

        // Step position
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;

        // Render Perler Bead (Circle with glossy highlight)
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${p.r}, ${p.g}, ${p.b})`;
        ctx.fill();

        // Subtle specular highlight on top face for authentic Perler Bead 3D look
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.28, p.y - p.size * 0.28, p.size * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.fill();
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

  // Mouse Move Event Handler (Canvas Physics + 3D Card Tilt)
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    stateRef.current.mouse.px = stateRef.current.mouse.x;
    stateRef.current.mouse.py = stateRef.current.mouse.y;
    stateRef.current.mouse.x = x;
    stateRef.current.mouse.y = y;
    stateRef.current.mouse.active = true;

    // Calculate 3D tilt
    const normX = (x / rect.width) * 2 - 1;
    const normY = (y / rect.height) * 2 - 1;

    setTilt({
      rx: -normY * 7.5,
      ry: normX * 7.5,
      glareX: (x / rect.width) * 100,
      glareY: (y / rect.height) * 100,
    });
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    stateRef.current.mouse.active = false;
    stateRef.current.mouse.x = -1000;
    stateRef.current.mouse.y = -1000;
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50 });
    setIsHovered(false);
  }, []);

  // Touch Move Event Handler (Mobile responsiveness)
  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!e.touches[0]) return;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    const y = e.touches[0].clientY - rect.top;

    stateRef.current.mouse.x = x;
    stateRef.current.mouse.y = y;
    stateRef.current.mouse.active = true;
  }, []);

  const handleTouchEnd = useCallback(() => {
    stateRef.current.mouse.active = false;
    stateRef.current.mouse.x = -1000;
    stateRef.current.mouse.y = -1000;
  }, []);

  // Click Handler: Fling Shockwave Pulse
  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    stateRef.current.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius: Math.max(rect.width, rect.height) * 0.7,
      strength: 28,
      alpha: 1,
    });
  }, []);

  // Fling all particles outwards (Explode / Scatter trigger)
  const handleScatterAll = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const w = stateRef.current.width;
    const h = stateRef.current.height;
    stateRef.current.shockwaves.push({
      x: w / 2,
      y: h / 2,
      radius: 5,
      maxRadius: Math.max(w, h),
      strength: 35,
      alpha: 1,
    });
  }, []);

  return (
    <section id="cover" className="pt-18 sm:pt-20 mb-6 sm:mb-8">
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-0">
        {/* 3D Perspective Card Container */}
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={handleClick}
          style={{
            transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: isHovered ? "transform 0.08s ease-out" : "transform 0.5s ease-out",
          }}
          className="relative h-72 sm:h-84 md:h-96 rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-[#fbfbfd] dark:bg-[#09090b] shadow-xs hover:border-rose-500/40 dark:hover:border-rose-500/35 hover:shadow-[0_16px_40px_rgba(225,29,72,0.12)] transition-shadow duration-300 overflow-hidden cursor-crosshair select-none"
        >
          {/* Subtle Cyber Blueprint Background Grid */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-30"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(120, 120, 120, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(120, 120, 120, 0.12) 1px, transparent 1px)`,
              backgroundSize: "20px 20px",
            }}
          />

          {/* Interactive Dynamic Radial Glare following cursor */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle 260px at ${tilt.glareX}% ${tilt.glareY}%, rgba(225, 29, 72, 0.14), transparent 80%)`,
              opacity: isHovered ? 1 : 0.4,
            }}
          />

          {/* Top Header Floating Status Bar */}
          <div className="absolute top-3 inset-x-3.5 z-20 flex items-center justify-between pointer-events-none">
            {/* Left: Artwork Title + Live Pulse Beacon */}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800 shadow-2xs font-geist-mono text-[11px] text-zinc-700 dark:text-zinc-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
              </span>
              <span className="font-semibold text-zinc-900 dark:text-white">Spider-Man</span>
              <span className="text-zinc-300 dark:text-zinc-700">·</span>
              <span className="text-zinc-500 dark:text-zinc-400 font-normal hidden sm:inline">
                {beadCount} Interactive Beads
              </span>
            </div>

            {/* Right: Interactive Mode Switcher + Pulse Button */}
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800 shadow-2xs font-mono text-[10.5px]">
                {(["repel", "vortex", "web"] as InteractionMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMode(m);
                    }}
                    className={`px-2 py-0.5 rounded-md capitalize transition-colors cursor-pointer ${
                      mode === m
                        ? "bg-rose-500 text-white font-medium shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    {m === "repel" ? "Scatter" : m === "vortex" ? "Vortex" : "Webs"}
                  </button>
                ))}
              </div>

              {/* Shockwave Pulse Trigger */}
              <button
                onClick={handleScatterAll}
                className="p-1.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-rose-500 hover:border-rose-500/40 transition-colors shadow-2xs cursor-pointer"
                title="Trigger Shockwave Burst"
                aria-label="Scatter Particles"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              </button>
            </div>
          </div>

          {/* Interactive Simulation Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 block w-full h-full"
          />

          {/* Bottom Hint Banner */}
          <div className="absolute bottom-2.5 inset-x-3.5 z-20 flex items-center justify-between pointer-events-none text-[10.5px] font-mono text-zinc-400 dark:text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-zinc-400 dark:bg-zinc-600" />
              Hover to scatter · Click for shockwave
            </span>
            <span className="hidden sm:inline text-zinc-400 dark:text-zinc-600">
              60 FPS Physics
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
