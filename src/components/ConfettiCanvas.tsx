import React, { useEffect, useRef } from 'react';

interface ConfettiCanvasProps {
  triggerKey: number;
  mode: 'burst' | 'victory';
  originX?: number; // 0..1 normalized
  originY?: number; // 0..1 normalized
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  shape: 'rect' | 'circle';
}

const FESTIVE_COLORS = ['#ffd166', '#e12d39', '#22a958', '#1d74f2', '#ffffff', '#ff7b89'];

export const ConfettiCanvas: React.FC<ConfettiCanvasProps> = React.memo(({
  triggerKey,
  mode,
  originX = 0.5,
  originY = 0.5,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (triggerKey <= 0) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.max(300, Math.round(rect.width || 600));
    const targetH = Math.max(300, Math.round(rect.height || 600));
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    const count = mode === 'victory' ? 120 : 54;
    for (let i = 0; i < count; i++) {
      const angle = mode === 'victory'
        ? Math.PI * 0.5 + (Math.random() - 0.5) * 2.2
        : Math.random() * Math.PI * 2;
      const speed = mode === 'victory'
        ? 4 + Math.random() * 10
        : 3.8 + Math.random() * 7.5;
      particlesRef.current.push({
        x: targetW * (mode === 'victory' ? Math.random() : originX),
        y: targetH * (mode === 'victory' ? -0.05 : originY),
        vx: mode === 'victory' ? (Math.random() - 0.5) * 6 : Math.cos(angle) * speed,
        vy: mode === 'victory' ? 2 + Math.random() * 6 : Math.sin(angle) * speed - 2.6,
        size: 5 + Math.random() * 6,
        color: FESTIVE_COLORS[i % FESTIVE_COLORS.length],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: mode === 'victory' ? 140 + Math.random() * 60 : 68 + Math.random() * 26,
        shape: i % 3 === 0 ? 'circle' : 'rect',
      });
    }

    if (rafRef.current !== null) return;

    const tick = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const list = particlesRef.current;
      const alive: Particle[] = [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.life++;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.985;
        p.rotation += p.vRot;

        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const rad = (p.rotation * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          ctx.setTransform(cos, sin, -sin, cos, p.x, p.y);
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        alive.push(p);
      }
      ctx.globalAlpha = 1;
      particlesRef.current = alive;

      if (alive.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [triggerKey, mode, originX, originY]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full z-40"
    />
  );
});
