import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  size: number;
  angle: number;
  vAngle: number;
  color: string;
  shape: 'circle' | 'pill' | 'diamond' | 'ring';
  alpha: number;
}

const PALETTE = [
  '#FF542E', // Vermilion
  '#F59E0B', // Solar Amber
  '#10B981', // Vivid Emerald
  '#E11D48', // Editorial Crimson
  '#0D9488', // Teal Mint
  '#84CC16', // Chartreuse
  '#111214', // Obsidian
];

export function KineticCanvas({
  density = 'hero',
  accentOverride,
  className = '',
}: {
  density?: 'hero' | 'strip';
  accentOverride?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const accentRef = useRef(accentOverride);
  accentRef.current = accentOverride;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let rafId = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    const bursts: Array<{ x: number; y: number; r: number; alpha: number; color: string }> = [];

    const shapes: Particle['shape'][] = ['circle', 'pill', 'diamond', 'ring'];
    const count = density === 'hero' ? 68 : 34;

    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        for (let i = 0; i < count; i++) {
          const bvx = (Math.random() - 0.5) * 0.42;
          const bvy = (Math.random() - 0.5) * 0.36;
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: bvx,
            vy: bvy,
            baseVx: bvx,
            baseVy: bvy,
            size: density === 'hero' ? 4 + Math.random() * 8 : 3.5 + Math.random() * 6,
            angle: Math.random() * Math.PI * 2,
            vAngle: (Math.random() - 0.5) * 0.015,
            color: PALETTE[i % PALETTE.length],
            shape: shapes[i % shapes.length],
            alpha: 0.28 + Math.random() * 0.48,
          });
        }
      }
    };

    resize();

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 &&
        pointer.x <= rect.width &&
        pointer.y >= 0 &&
        pointer.y <= rect.height;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const bx = e.clientX - rect.left;
      const by = e.clientY - rect.top;
      if (bx < 0 || bx > rect.width || by < 0 || by > rect.height) return;

      bursts.push({
        x: bx,
        y: by,
        r: 6,
        alpha: 0.6,
        color: accentRef.current || '#FF542E',
      });

      for (const p of particles) {
        const dx = p.x - bx;
        const dy = p.y - by;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 220) {
          const push = ((220 - dist) / 220) * 6.5;
          p.vx += (dx / dist) * push;
          p.vy += (dy / dist) * push;
        }
      }
    };

    const onResize = () => resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const drawParticle = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.alpha;
      const fillColor =
        accentRef.current && Math.random() < 0 ? accentRef.current : p.color;

      if (p.shape === 'circle') {
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'pill') {
        ctx.fillStyle = fillColor;
        const w = p.size * 2.1;
        const h = p.size * 0.72;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
        ctx.fill();
      } else if (p.shape === 'diamond') {
        ctx.fillStyle = fillColor;
        const s = p.size * 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = fillColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const step = () => {
      ctx.clearRect(0, 0, width, height);

      // Click shockwave rings
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.r += 5.2;
        b.alpha *= 0.93;
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = b.alpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (b.alpha < 0.03) bursts.splice(i, 1);
      }

      for (const p of particles) {
        if (!prefersReduced) {
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            const radius = 145;
            if (dist < radius && dist > 0.5) {
              const force = ((radius - dist) / radius) * 0.95;
              // Radial repulsion + subtle orbital swirl
              p.vx += (dx / dist) * force - (dy / dist) * force * 0.25;
              p.vy += (dy / dist) * force + (dx / dist) * force * 0.25;
            }
          }

          // Smooth spring back toward gentle drift velocity
          p.vx += (p.baseVx - p.vx) * 0.045;
          p.vy += (p.baseVy - p.vy) * 0.045;
          p.x += p.vx;
          p.y += p.vy;
          p.angle += p.vAngle;

          if (p.x < -30) p.x = width + 30;
          if (p.x > width + 30) p.x = -30;
          if (p.y < -30) p.y = height + 30;
          if (p.y > height + 30) p.y = -30;
        }
        drawParticle(p);
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(step);
      }
    };

    step();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
