/** Player pictures: a mirrored selfie or a drawn face, 96 pixels wide. */

const SIZE = 96;
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;

function blank(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  return [canvas, canvas.getContext('2d') as CanvasRenderingContext2D];
}

/** Crops the middle of a photo and flips it, so people look the way they do in a mirror. */
export async function selfie(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const [canvas, context] = blank();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const left = (image.naturalWidth - side) / 2;
    // Slightly above the middle, where the face usually is.
    const top = (image.naturalHeight - side) / 2.4;
    context.imageSmoothingQuality = 'high';
    context.translate(SIZE, 0);
    context.scale(-1, 1);
    context.drawImage(image, left, top, side, side, 0, 0, SIZE, SIZE);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws a random cartoon face. */
export function drawnFace(): string {
  const [canvas, context] = blank();
  const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  };
  const shape = (...points: [number, number][]) => {
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x, y);
    context.closePath();
    context.fill();
  };
  const ink = '#201018';
  const skin = pick(['#ffdcc0', '#f3c19a', '#d99e6e', '#b57a4c', '#8a5633', '#5e3a22']);
  const hair = pick(['#1b1216', '#3b2314', '#7a4320', '#d99a2b', '#c8401f', '#e0e0ea', '#e0115f', '#4b2bd0']);
  const shirt = pick(['#e0115f', '#1557d6', '#0f8a43', '#ff7a1a', '#35062c']);
  const hairStyle = pick(['short', 'short', 'long', 'bunches', 'curly'] as const);

  context.fillStyle = pick(['#ffc21a', '#3fe0d0', '#ff8fb8', '#8fc4ff', '#b79bff', '#8be08b', '#ff9f5a']);
  context.fillRect(0, 0, SIZE, SIZE);
  if (hairStyle === 'long') oval(48, 56, 31, 34, hair);
  if (hairStyle === 'bunches') {
    oval(20, 62, 12, 24, hair);
    oval(76, 62, 12, 24, hair);
  }
  oval(48, 104, 36, 26, shirt);
  context.fillStyle = skin;
  context.fillRect(40, 66, 16, 16);
  oval(48, 48, 24, 27, skin);
  oval(24, 50, 5, 7, skin);
  oval(72, 50, 5, 7, skin);

  if (hairStyle === 'curly') {
    for (let i = 0; i < 7; i++) oval(26 + i * 7.4, 26 - Math.sin((i / 6) * Math.PI) * 9, 9, 9, hair);
  } else {
    context.fillStyle = hair;
    context.beginPath();
    context.arc(48, 42, 25, Math.PI, 0);
    context.quadraticCurveTo(60 + Math.random() * 10, 26 + Math.random() * 8, 48, 31);
    context.quadraticCurveTo(34, 34, 23, 42);
    context.fill();
  }

  const eyes = pick(['happy', 'open', 'glasses', 'shades'] as const);
  context.strokeStyle = ink;
  for (const x of [38, 58]) {
    if (eyes === 'happy') {
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, 51, 4.5, Math.PI, 0);
      context.stroke();
      continue;
    }
    oval(x, 49, 4.6, 5.4, '#fff');
    oval(x + 1, 50, 2.6, 3.2, ink);
    if (eyes === 'glasses') {
      context.lineWidth = 2.6;
      context.beginPath();
      context.arc(x, 49, 8.5, 0, Math.PI * 2);
      context.stroke();
    }
  }
  if (eyes === 'glasses') {
    context.beginPath();
    context.moveTo(46.5, 49);
    context.lineTo(49.5, 49);
    context.stroke();
  }
  if (eyes === 'shades') {
    context.fillStyle = ink;
    context.fillRect(27, 43, 19, 12);
    context.fillRect(50, 43, 19, 12);
    context.fillRect(40, 44, 16, 4);
  }

  context.fillStyle = context.strokeStyle = '#8a1f2f';
  context.lineWidth = 3;
  context.beginPath();
  if (Math.random() < 0.5) {
    context.arc(48, 59, 8, 0, Math.PI);
    context.fill();
  } else {
    context.arc(48, 57, 9, 0.25, Math.PI - 0.25);
    context.stroke();
  }

  const hat = pick(['party', 'crown', 'none', 'none'] as const);
  if (hat === 'party') {
    context.fillStyle = shirt;
    shape([30, 25], [50, -2], [68, 25]);
    oval(50, 3, 5, 5, '#fff');
  }
  if (hat === 'crown') {
    context.fillStyle = '#ffc21a';
    context.strokeStyle = '#8a5a00';
    context.lineWidth = 1.5;
    shape([28, 25], [26, 6], [38, 15], [48, 2], [58, 15], [70, 6], [68, 25]);
    context.stroke();
  }
  return canvas.toDataURL('image/jpeg', 0.85);
}
