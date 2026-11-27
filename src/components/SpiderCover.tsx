import React, { useRef, useEffect, useCallback } from "react";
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
  size: number;
  isEye: boolean;
  isTendril: boolean;
  dripFactor: number;
}

interface WebNode {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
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

export const SpiderCover: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mutable animation state inside ref for 60fps rendering without re-renders
  const stateRef = useRef({
    particles: [] as PixelParticle[],
    webNodes: [] as WebNode[],
    spokes: [] as Array<{ x1: number; y1: number; x2: number; y2: number }>,
    mouse: { x: -1000, y: -1000, active: false },
    shockwaves: [] as Shockwave[],
    isInView: true,
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
  });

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

      // Scale Spider-Man Pixel Grid
      // Grid: 56 cols x 80 rows
      const gridW = 56;
      const gridH = 80;
      const fitScale = Math.min((w * 0.90) / gridW, (h * 0.88) / gridH);
      const offsetX = (w - gridW * fitScale) / 2;
      const offsetY = (h - gridH * fitScale) / 2;
      const tileSize = Math.max(1, fitScale * 0.96);

      // 1. Initialize Spider-Man Pixels
      stateRef.current.particles = SPIDER_PIXELS.map((p: SpiderPixel) => {
        const hx = p.col * fitScale + offsetX;
        const hy = p.row * fitScale + offsetY;
        const dripFactor = Math.max(0, (p.row - 50) / 30);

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
          size: tileSize,
          isEye: p.isEye,
          isTendril: p.isTendril,
          dripFactor,
        };
      });

      // 2. Initialize Ambient Web Nodes spanning left and right wings
      const leftWidth = Math.max(20, offsetX - 25);
      const rightStart = offsetX + gridW * fitScale + 25;
      const rightWidth = Math.max(20, w - rightStart - 25);
      const newWebNodes: WebNode[] = [];

      const nodeColors = [
        "rgba(225, 29, 72, 0.75)",   // Crimson
        "rgba(244, 63, 94, 0.65)",   // Rose
        "rgba(245, 158, 11, 0.65)",  // Amber
        "rgba(56, 189, 248, 0.65)",  // Ice-cyan
        "rgba(161, 161, 170, 0.45)", // Slate
      ];

      // Left wing nodes (14 nodes)
      for (let i = 0; i < 14; i++) {
        const hx = 24 + Math.random() * leftWidth;
        const hy = 16 + Math.random() * (h - 32);
        newWebNodes.push({
          homeX: hx,
          homeY: hy,
          x: hx,
          y: hy,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          size: 1.8 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          color: nodeColors[i % nodeColors.length],
        });
      }

      // Right wing nodes (14 nodes)
      for (let i = 0; i < 14; i++) {
        const hx = rightStart + Math.random() * rightWidth;
        const hy = 16 + Math.random() * (h - 32);
        newWebNodes.push({
          homeX: hx,
          homeY: hy,
          x: hx,
          y: hy,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          size: 1.8 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          color: nodeColors[(i + 2) % nodeColors.length],
        });
      }

      stateRef.current.webNodes = newWebNodes;

      // 3. Spider-Web Anchor Spokes connecting Spider-Man to the outer perimeter
      const centerX = w / 2;
      const spokes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [
        // Left anchors
        { x1: offsetX + 4, y1: offsetY + 18 * fitScale, x2: 0, y2: h * 0.18 },
        { x1: offsetX + 2, y1: offsetY + 42 * fitScale, x2: 0, y2: h * 0.50 },
        { x1: offsetX + 6, y1: offsetY + 65 * fitScale, x2: 0, y2: h * 0.82 },
        // Right anchors
        { x1: offsetX + gridW * fitScale - 4, y1: offsetY + 18 * fitScale, x2: w, y2: h * 0.18 },
        { x1: offsetX + gridW * fitScale - 2, y1: offsetY + 42 * fitScale, x2: w, y2: h * 0.50 },
        { x1: offsetX + gridW * fitScale - 6, y1: offsetY + 65 * fitScale, x2: w, y2: h * 0.82 },
        // Top & Bottom diagonal web anchors
        { x1: centerX - 18 * fitScale, y1: offsetY + 2, x2: w * 0.22, y2: 0 },
        { x1: centerX + 18 * fitScale, y1: offsetY + 2, x2: w * 0.78, y2: 0 },
        { x1: centerX - 12 * fitScale, y1: offsetY + gridH * fitScale - 4, x2: w * 0.28, y2: h },
        { x1: centerX + 12 * fitScale, y1: offsetY + gridH * fitScale - 4, x2: w * 0.72, y2: h },
      ];

      stateRef.current.spokes = spokes;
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

      const { width: w, height: h, dpr, mouse, particles, webNodes, spokes, shockwaves, time } = stateRef.current;
      if (w === 0 || h === 0 || particles.length === 0) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Ambient Background Glow Behind Spider-Man
      const ambientGlow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.min(w, h) * 0.85);
      ambientGlow.addColorStop(0, "rgba(225, 29, 72, 0.18)");
      ambientGlow.addColorStop(0.45, "rgba(225, 29, 72, 0.05)");
      ambientGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = ambientGlow;
      ctx.fillRect(0, 0, w, h);

      // 2. Draw Structural Spider-Web Spokes connecting to outer edges
      ctx.lineWidth = 0.75;
      for (let i = 0; i < spokes.length; i++) {
        const s = spokes[i];
        // Organic web sag
        const midX = (s.x1 + s.x2) / 2;
        const midY = (s.y1 + s.y2) / 2 + Math.sin(time * 1.5 + i) * 3;

        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(midX, midY, s.x2, s.y2);
        ctx.strokeStyle = "rgba(225, 29, 72, 0.12)";
        ctx.stroke();
      }

      // 3. Draw Interconnecting Web Strands between adjacent Web Nodes
      for (let i = 0; i < webNodes.length; i++) {
        const n1 = webNodes[i];
        for (let j = i + 1; j < webNodes.length; j++) {
          const n2 = webNodes[j];
          const dx = n1.x - n2.x;
          const dy = n1.y - n2.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 75 * 75) {
            const alpha = (1 - Math.sqrt(distSq) / 75) * 0.22;
            ctx.beginPath();
            ctx.moveTo(n1.x, n1.y);
            ctx.lineTo(n2.x, n2.y);
            ctx.strokeStyle = `rgba(225, 29, 72, ${alpha})`;
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }
      }

      // 4. Update and Render Ambient Floating Web Nodes
      const hoverRadius = Math.min(w, h) * 0.24;

      for (let i = 0; i < webNodes.length; i++) {
        const n = webNodes[i];

        // Idle drift floating physics
        const idleX = Math.cos(time * 1.2 + n.phase) * 4;
        const idleY = Math.sin(time * 1.5 + n.phase) * 3.5;
        const targetX = n.homeX + idleX;
        const targetY = n.homeY + idleY;

        // Mouse interaction on web nodes
        if (mouse.active) {
          const dx = n.x - mouse.x;
          const dy = n.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius * 1.2 && dist > 0.01) {
            const factor = 1 - dist / (hoverRadius * 1.2);
            const force = factor * factor * 2.2;
            n.vx += (dx / dist) * force;
            n.vy += (dy / dist) * force;
          }
        }

        // Spring recovery
        n.vx += (targetX - n.x) * 0.12;
        n.vy += (targetY - n.y) * 0.12;
        n.vx *= 0.80;
        n.vy *= 0.80;

        n.x += n.vx;
        n.y += n.vy;

        // Render Web Node Pixel / Diamond
        ctx.fillStyle = n.color;
        ctx.fillRect(n.x - n.size / 2, n.y - n.size / 2, n.size, n.size);

        // Subtle specular glow on select nodes
        if (i % 3 === 0) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.size * 1.8, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(244, 63, 94, 0.10)";
          ctx.fill();
        }
      }

      // 5. Update Shockwaves
      for (let sIdx = shockwaves.length - 1; sIdx >= 0; sIdx--) {
        const sw = shockwaves[sIdx];
        sw.radius += 320 * dt;
        sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);

        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${sw.alpha * 0.65})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        if (sw.radius >= sw.maxRadius) {
          shockwaves.splice(sIdx, 1);
        }
      }

      // 6. Interactive Cursor Web Filaments Connecting to Nearest Elements (Across Full Canvas)
      if (mouse.active) {
        let connected = 0;

        // Connect to nearest Spider-Man pixels
        for (let i = 0; i < particles.length && connected < 3; i += 5) {
          const p = particles[i];
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius) {
            connected++;
            const opacity = (1 - dist / hoverRadius) * 0.40;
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

        // Connect to nearest Web Nodes on the left or right wings
        for (let i = 0; i < webNodes.length && connected < 5; i++) {
          const n = webNodes[i];
          const dx = n.x - mouse.x;
          const dy = n.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius * 1.1) {
            connected++;
            const opacity = (1 - dist / (hoverRadius * 1.1)) * 0.45;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            const midX = (mouse.x + n.x) / 2;
            const midY = (mouse.y + n.y) / 2 + dist * 0.04;
            ctx.quadraticCurveTo(midX, midY, n.x, n.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${opacity})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      // 7. Stable Particle Physics & Spider-Man Pixel Rendering
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Idle gentle breathing on tendrils
        const idleOffsetY = Math.sin(time * 2.0 + p.homeX * 0.04) * p.dripFactor * 2.0;
        const targetX = p.homeX;
        const targetY = p.homeY + idleOffsetY;

        // Subtle Mouse Repulsion Force
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < hoverRadius && dist > 0.01) {
            const factor = 1 - dist / hoverRadius;
            const force = factor * factor * 2.6;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        // Apply Shockwave impulses
        for (let sIdx = 0; sIdx < shockwaves.length; sIdx++) {
          const sw = shockwaves[sIdx];
          const sdx = p.x - sw.x;
          const sdy = p.y - sw.y;
          const sdist = Math.hypot(sdx, sdy);
          const diff = Math.abs(sdist - sw.radius);

          if (diff < 20 && sdist > 0.1) {
            const impulse = (1 - diff / 20) * 4.5 * sw.alpha;
            p.vx += (sdx / sdist) * impulse;
            p.vy += (sdy / sdist) * impulse;
          }
        }

        // Crisp, responsive spring return
        p.vx += (targetX - p.x) * 0.15;
        p.vy += (targetY - p.y) * 0.15;
        p.vx *= 0.78;
        p.vy *= 0.78;

        // Tight velocity clamp
        p.vx = Math.max(-5.5, Math.min(5.5, p.vx));
        p.vy = Math.max(-5.5, Math.min(5.5, p.vy));

        p.x += p.vx;
        p.y += p.vy;

        // Render Pixel Tile (Square Micro-tile)
        ctx.fillStyle = `rgb(${p.r}, ${p.g}, ${p.b})`;

        if (p.isEye && p.r > 200 && p.g > 200) {
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 4;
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
  }, []);

  const handleMouseLeave = useCallback(() => {
    stateRef.current.mouse.active = false;
    stateRef.current.mouse.x = -1000;
    stateRef.current.mouse.y = -1000;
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
  }, []);

  const handleTouchEnd = useCallback(() => {
    stateRef.current.mouse.active = false;
    stateRef.current.mouse.x = -1000;
    stateRef.current.mouse.y = -1000;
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
      maxRadius: Math.max(rect.width, rect.height) * 0.7,
      strength: 15,
      alpha: 1,
    });
  }, []);

  return (
    <section id="cover" className="pt-16 sm:pt-18 mb-4 sm:mb-6">
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-0">
        {/* Card Container: Half Height, Flat (No 3D Movement), Zero Text */}
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={handleClick}
          className="relative h-36 sm:h-40 md:h-44 rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-[#fbfbfd] dark:bg-[#09090b] shadow-xs hover:border-rose-500/35 transition-colors duration-300 overflow-hidden cursor-crosshair select-none"
        >
          {/* Subtle Cyber Blueprint Background Grid */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-30 dark:opacity-20"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(120, 120, 120, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(120, 120, 120, 0.12) 1px, transparent 1px)`,
              backgroundSize: "20px 20px",
            }}
          />

          {/* Minimalist Viewport Corner Crosshairs */}
          <div aria-hidden="true" className="absolute top-2.5 left-3 text-[10px] font-mono text-zinc-300 dark:text-zinc-700 pointer-events-none select-none">
            +
          </div>
          <div aria-hidden="true" className="absolute top-2.5 right-3 text-[10px] font-mono text-zinc-300 dark:text-zinc-700 pointer-events-none select-none">
            +
          </div>
          <div aria-hidden="true" className="absolute bottom-2.5 left-3 text-[10px] font-mono text-zinc-300 dark:text-zinc-700 pointer-events-none select-none">
            +
          </div>
          <div aria-hidden="true" className="absolute bottom-2.5 right-3 text-[10px] font-mono text-zinc-300 dark:text-zinc-700 pointer-events-none select-none">
            +
          </div>

          {/* Interactive Simulation Canvas */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 block w-full h-full"
          />
        </div>
      </div>
    </section>
  );
};
