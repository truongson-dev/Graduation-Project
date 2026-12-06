import { useEffect, useRef } from 'react';

type Rocket = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  radius: number;
  color: string;
};

const FIREWORK_COLORS = [
  '#0cb5b2',
  '#5ce1e6',
  '#ffc035',
  '#ffdf35',
  '#38bdf8',
  '#fb7185',
  '#ffffff',
];

export function CompletionFireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];

    const launchRocket = (sideHint?: number) => {
      const centerX = width / 2;
      const centerY = height / 2;
      const spreadX = Math.min(260, width * 0.24);
      const direction = sideHint ?? (Math.random() * 2 - 1);
      const startX = centerX + direction * (40 + Math.random() * 90);
      const startY = centerY + 36 + Math.random() * 28;
      const targetX = centerX + direction * (spreadX * (0.45 + Math.random() * 0.65));
      const targetY = Math.max(56, centerY - (140 + Math.random() * Math.min(180, height * 0.24)));
      const flightFrames = 28 + Math.random() * 10;
      const gravity = 0.22;
      const vx = (targetX - startX) / flightFrames;
      const vy = (targetY - startY - 0.5 * gravity * flightFrames * flightFrames) / flightFrames;

      rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY,
        color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
        trail: [],
      });
    };

    const explodeRocket = (rocket: Rocket) => {
      const count = 34 + Math.floor(Math.random() * 12);
      const secondaryColor =
        FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];

      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = 2.2 + Math.random() * 4.4;
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.011,
          radius: 1.6 + Math.random() * 1.8,
          color: i % 3 === 0 ? secondaryColor : rocket.color,
        });
      }
    };

    const timers: number[] = [];
    const scheduleBurst = (delayMs: number, sideHint: number) => {
      timers.push(window.setTimeout(() => launchRocket(sideHint), delayMs));
    };

    // Initial celebratory salvo launching from behind the popup
    scheduleBurst(40, -0.85);
    scheduleBurst(140, 0.85);
    scheduleBurst(320, -0.2);
    scheduleBurst(540, 0.45);
    scheduleBurst(820, -0.65);
    scheduleBurst(1120, 0.7);
    scheduleBurst(1500, 0.05);

    const salvoInterval = window.setInterval(() => {
      launchRocket(-0.8 + Math.random() * 0.4);
      timers.push(window.setTimeout(() => launchRocket(0.4 + Math.random() * 0.45), 220));
    }, 2400);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const rocket = rockets[i];
        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 7) rocket.trail.shift();

        rocket.x += rocket.vx;
        rocket.y += rocket.vy;
        rocket.vy += 0.22;

        for (let t = 0; t < rocket.trail.length; t += 1) {
          const point = rocket.trail[t];
          ctx.globalAlpha = ((t + 1) / rocket.trail.length) * 0.7;
          ctx.fillStyle = rocket.color;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(rocket.x, rocket.y, 2.4, 0, Math.PI * 2);
        ctx.fill();

        if (rocket.vy >= -0.6 || rocket.y <= rocket.targetY) {
          explodeRocket(rocket);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i];
        spark.vx *= 0.965;
        spark.vy = spark.vy * 0.965 + 0.055;
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.alpha -= spark.decay;

        if (spark.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = spark.alpha;
        ctx.fillStyle = spark.color;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
      window.clearInterval(salvoInterval);
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="completion-fireworks"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[51] h-dvh w-screen"
    />
  );
}
