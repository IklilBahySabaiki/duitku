import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import zlib from "node:zlib";

const width = 1200;
const height = 420;
const out = join(process.cwd(), "public", "duitku-campus-finance.png");
const rgba = Buffer.alloc(width * height * 4);

const palette = {
  paper: [246, 248, 243],
  mint: [185, 231, 217],
  teal: [15, 118, 110],
  blue: [46, 111, 190],
  amber: [238, 178, 68],
  ink: [41, 37, 36],
};

function blend(a, b, t) {
  return a.map((value, index) => Math.round(value + (b[index] - value) * t));
}

function setPixel(x, y, color, alpha = 255) {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  const index = (y * width + x) * 4;
  rgba[index] = color[0];
  rgba[index + 1] = color[1];
  rgba[index + 2] = color[2];
  rgba[index + 3] = alpha;
}

function fillCircle(cx, cy, radius, color, alpha = 255) {
  for (let y = cy - radius; y <= cy + radius; y += 1) {
    for (let x = cx - radius; x <= cx + radius; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= radius * radius) {
        setPixel(x, y, color, alpha);
      }
    }
  }
}

function drawLine(x1, y1, x2, y2, color, thickness = 3) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = Math.round(x1 + (x2 - x1) * t);
    const y = Math.round(y1 + (y2 - y1) * t);
    fillCircle(x, y, thickness, color, 255);
  }
}

for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    const horizontal = x / width;
    const vertical = y / height;
    const base = blend(palette.paper, palette.mint, horizontal * 0.42 + vertical * 0.18);
    const wave = Math.sin((x + y * 0.75) / 36) * 5;
    setPixel(x, y, base.map((channel) => Math.max(0, Math.min(255, channel + wave))));
  }
}

for (let x = 0; x < width; x += 72) {
  drawLine(x, 0, x, height, [226, 232, 224], 1);
}

for (let y = 36; y < height; y += 72) {
  drawLine(0, y, width, y, [226, 232, 224], 1);
}

const points = [
  [100, 300],
  [230, 260],
  [350, 286],
  [480, 210],
  [620, 236],
  [760, 155],
  [900, 180],
  [1040, 104],
  [1140, 126],
];

for (let i = 0; i < points.length - 1; i += 1) {
  drawLine(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], palette.teal, 5);
}

points.forEach(([x, y], index) => {
  fillCircle(x, y, index % 2 === 0 ? 18 : 14, index % 3 === 0 ? palette.amber : palette.blue, 235);
  fillCircle(x, y, 6, palette.ink, 220);
});

for (let i = 0; i < 18; i += 1) {
  const x = 80 + i * 62;
  const h = 36 + ((i * 31) % 128);
  const color = i % 3 === 0 ? palette.amber : i % 3 === 1 ? palette.blue : palette.teal;
  for (let y = height - 44; y > height - 44 - h; y -= 1) {
    for (let dx = 0; dx < 28; dx += 1) setPixel(x + dx, y, color, 210);
  }
}

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const raw = Buffer.alloc((width * 4 + 1) * height);
for (let y = 0; y < height; y += 1) {
  raw[y * (width * 4 + 1)] = 0;
  rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(width, 0);
ihdr.writeUInt32BE(height, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

await mkdir(dirname(out), { recursive: true });
await writeFile(
  out,
  Buffer.concat([signature, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]),
);

console.log(out);
