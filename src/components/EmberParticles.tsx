import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface EmberSparksProps {
  count?: number;
  className?: string;
}

interface Spark {
  x: number;
  y: number;
  size: number;
  speedY: number;
  driftPhase: number;
  driftSpeed: number;
  alpha: number;
  color: string;
}

const EMBER_COLORS = ['#F0A52B', '#FFCA66', '#E57C24', '#FF9F40'];

export function EmberParticles({ count = 24, className = '' }: EmberSparksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const effectiveCount = width < 640 ? Math.min(count, 12) : count;

    const makeSpark = (startRandomY: boolean): Spark => ({
      x: Math.random() * Math.max(width, 320),
      y: startRandomY ? Math.random() * Math.max(height, 320) : height + Math.random() * 40,
      size: 1.5 + Math.random() * 2.2,
      speedY: 0.24 + Math.random() * 0.44,
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: 0.011 + Math.random() * 0.014,
      alpha: 0.18 + Math.random() * 0.42,
      color: EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
    });

    const sparks: Spark[] = Array.from({ length: effectiveCount }, () => makeSpark(true));

    const draw = () => {
      if (document.hidden) return;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < sparks.length; i += 1) {
        const s = sparks[i];
        s.y -= s.speedY;
        s.driftPhase += s.driftSpeed;
        s.x += Math.sin(s.driftPhase) * 0.32;

        const verticalFade =
          s.y < height * 0.22
            ? Math.max(0, s.y / (height * 0.22))
            : s.y > height * 0.85
            ? Math.max(0, (height - s.y) / (height * 0.15))
            : 1;

        ctx.globalAlpha = s.alpha * verticalFade;
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);

        if (s.y < -12) {
          sparks[i] = makeSpark(false);
        }
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    const start = () => { if (!document.hidden && !rafId) rafId = window.requestAnimationFrame(draw); };
    const stop = () => { if (rafId) window.cancelAnimationFrame(rafId); rafId = 0; };
    const onVisibilityChange = () => { if (document.hidden) stop(); else start(); };
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [count, prefersReduced]);

  if (prefersReduced) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none ${className}`}
    />
  );
}
