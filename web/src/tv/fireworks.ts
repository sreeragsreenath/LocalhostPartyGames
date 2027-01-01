/** Fireworks over the skyline, with their reflection in the water. */
import { $, calm } from './dom.ts';
import { pick } from './logic.ts';

const COLORS = ['#ff4f9a', '#ffc21a', '#3fe0d0', '#ffffff', '#ff7a1a', '#b79bff', '#6dff9c'];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  gravity: number;
}

interface Rocket {
  x: number;
  y: number;
  top: number;
  speed: number;
  color: string;
}

let running = false;
export const stopFireworks = () => {
  running = false;
};

export function startFireworks() {
  if (running || calm) return;
  running = true;
  const canvas = $<HTMLCanvasElement>('fw');
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  let sparks: Spark[] = [];
  let rockets: Rocket[] = [];
  let frame = 0;
  let width = 0;
  let height = 0;
  // The skyline is 1600 by 900 and covers the screen, lined up with the bottom.
  let scale = 1;
  let left = 0;
  let water = 0;

  const resize = () => {
    if (width === innerWidth && height === innerHeight) return;
    width = canvas.width = innerWidth;
    height = canvas.height = innerHeight;
    scale = Math.max(width / 1600, height / 900);
    left = (width - 1600 * scale) / 2;
    water = height - 170 * scale;
  };

  const burst = (x: number, y: number, size = 1) => {
    const main = pick(COLORS);
    const accent = pick(COLORS);
    const speed = (3.2 + Math.random() * 3) * size * Math.max(0.7, scale);
    const kind = Math.random();
    for (let i = 0; i < 84; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (kind < 0.35 ? 1 : Math.sqrt(Math.random()));
      const color = i % 3 ? main : accent;
      const gravity = kind > 0.7 ? 0.075 : 0.04;
      sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: 85, color, gravity });
    }
  };

  const draw = () => {
    if (!running) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    resize();
    // Fade the last frame a little, which leaves trails.
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = 'rgba(0,0,0,.15)';
    context.fillRect(0, 0, width, height);
    context.clearRect(0, water, width, height);
    context.globalCompositeOperation = 'lighter';

    const needleX = left + 684 * scale;
    const needleY = height - 528 * scale;
    if (frame % 30 === 0) {
      rockets.push({
        x: width * (0.06 + Math.random() * 0.88),
        y: water,
        top: height * (0.08 + Math.random() * 0.38),
        speed: height / 70,
        color: pick(COLORS),
      });
    }
    if ((frame < 420 || frame % 240 < 60) && frame % 3 === 0) {
      for (const side of [-1, 1]) {
        sparks.push({
          x: needleX,
          y: needleY,
          vx: side * (1 + Math.random() * 4) * scale,
          vy: -(3 + Math.random() * 5) * scale,
          life: 60,
          color: side < 0 ? '#ffc21a' : '#ff4f9a',
          gravity: 0.09,
        });
      }
    }
    if (frame % 170 === 0) burst(needleX, needleY - 60 * scale, 1.5);
    frame++;

    rockets = rockets.filter((rocket) => {
      rocket.y -= rocket.speed;
      rocket.speed *= 0.99;
      context.globalAlpha = 0.9;
      context.fillStyle = rocket.color;
      context.fillRect(rocket.x - 1.5, rocket.y, 3, 14);
      if (rocket.y > rocket.top && rocket.speed >= 1.5) return true;
      burst(rocket.x, rocket.y);
      return false;
    });

    sparks = sparks.filter((spark) => spark.life-- > 0);
    for (const spark of sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vx *= 0.972;
      spark.vy = spark.vy * 0.972 + spark.gravity;
      if (spark.y > water) continue;
      context.globalAlpha = Math.max(0, Math.min(1, spark.life / 45));
      context.fillStyle = spark.color;
      context.beginPath();
      context.arc(spark.x, spark.y, 2.6, 0, Math.PI * 2);
      context.fill();
    }

    const depth = height - water;
    context.globalAlpha = 0.38;
    context.save();
    context.translate(0, water);
    context.scale(1, -1);
    context.drawImage(canvas, 0, 0, width, water, 0, -depth, width, depth);
    context.restore();
    context.globalAlpha = 1;
    requestAnimationFrame(draw);
  };
  draw();
}
