import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(width, height, drawFn) {
  const bytesPerPixel = 4;
  const rowSize = width * bytesPerPixel + 1; // 1 byte for filter type 0
  const buffer = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    buffer[rowOffset] = 0; // Filter 0: None

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * bytesPerPixel;
      const [r, g, b, a] = drawFn(x, y, width, height);
      buffer[pixelOffset] = r;
      buffer[pixelOffset + 1] = g;
      buffer[pixelOffset + 2] = b;
      buffer[pixelOffset + 3] = a;
    }
  }

  const idatData = zlib.deflateSync(buffer);

  // PNG Signature
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  // IHDR Chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type 6 (RGBA)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const ihdrChunk = createChunk('IHDR', ihdr);

  // IDAT Chunk
  const idatChunk = createChunk('IDAT', idatData);

  // IEND Chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(8 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);

  const crcData = Buffer.alloc(4 + len);
  chunk.copy(crcData, 0, 4, 8 + len);
  const crc = crc32(crcData);
  chunk.writeUInt32BE(crc >>> 0, 8 + len);

  return chunk;
}

// CRC32 implementation
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) {
      c = 0xedb88320 ^ (c >>> 1);
    } else {
      c = c >>> 1;
    }
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return crc ^ 0xffffffff;
}

// Drawing Functions for Shiftly Branding
// Dark background (#0f172a), Cyan/Indigo medical gradient feel, crisp S shape + Cross
function drawShiftlyIcon(x, y, w, h, isMaskable = false) {
  const cx = w / 2;
  const cy = h / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const maxRadius = w / 2;

  // Background
  if (!isMaskable && dist > maxRadius * 0.92) {
    // Rounded corner transparent edge for standard icon
    const cornerR = w * 0.22;
    // Check squircle bounds
    const rx = Math.abs(x - cx) - (w / 2 - cornerR);
    const ry = Math.abs(y - cy) - (h / 2 - cornerR);
    if (rx > 0 && ry > 0 && (rx * rx + ry * ry > cornerR * cornerR)) {
      return [0, 0, 0, 0]; // Transparent
    }
  }

  // Base Background: Deep Navy #0f172a
  let r = 15;
  let g = 23;
  let b = 42;
  let a = 255;

  // Subtle radial gradient center glow (#1e293b)
  const normDist = dist / maxRadius;
  if (normDist < 0.8) {
    const factor = (1 - normDist);
    r += Math.round(15 * factor);
    g += Math.round(25 * factor);
    b += Math.round(45 * factor);
  }

  // Shiftly "S" + Medical Pulse Badge Geometry
  // Inner container shield / circle
  const innerR = w * 0.32;
  if (dist < innerR) {
    // Primary Cyan-Blue Badge Accent (#0284c7 -> #2563eb)
    const t = (y / h);
    r = Math.round(2 + t * 35);
    g = Math.round(132 + t * 50);
    b = Math.round(230 + t * 20);

    // Cross motif in center
    const crossWidth = w * 0.05;
    const crossLen = w * 0.16;
    const inHorizCross = Math.abs(dy) < crossWidth && Math.abs(dx) < crossLen;
    const inVertCross = Math.abs(dx) < crossWidth && Math.abs(dy) < crossLen;

    if (inHorizCross || inVertCross) {
      r = 255;
      g = 255;
      b = 255;
    }
  }

  // Outer ring border (#38bdf8 cyan border)
  if (dist >= innerR && dist <= innerR * 1.08) {
    r = 56;
    g = 189;
    b = 248;
  }

  return [r, g, b, a];
}

const iconsDir = path.join(process.cwd(), 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

const sizes = [
  { name: 'icon-192x192.png', width: 192, height: 192, maskable: false },
  { name: 'icon-256x256.png', width: 256, height: 256, maskable: false },
  { name: 'icon-384x384.png', width: 384, height: 384, maskable: false },
  { name: 'icon-512x512.png', width: 512, height: 512, maskable: false },
  { name: 'icon-maskable-192x192.png', width: 192, height: 192, maskable: true },
  { name: 'icon-maskable-512x512.png', width: 512, height: 512, maskable: true },
  { name: 'apple-touch-icon.png', width: 180, height: 180, maskable: true },
  { name: 'shortcut-calendar.png', width: 96, height: 96, maskable: false },
  { name: 'shortcut-leave.png', width: 96, height: 96, maskable: false },
  { name: 'shortcut-profile.png', width: 96, height: 96, maskable: false }
];

console.log('Generating Shiftly PWA Icons...');
for (const icon of sizes) {
  const filePath = path.join(iconsDir, icon.name);
  const pngBuf = createPNG(icon.width, icon.height, (x, y, w, h) => drawShiftlyIcon(x, y, w, h, icon.maskable));
  fs.writeFileSync(filePath, pngBuf);
  console.log(`Created ${icon.name} (${icon.width}x${icon.height})`);
}

// Generate favicon files in public/
const fav32 = createPNG(32, 32, (x, y, w, h) => drawShiftlyIcon(x, y, w, h, false));
fs.writeFileSync(path.join(process.cwd(), 'public', 'favicon-32x32.png'), fav32);
const fav16 = createPNG(16, 16, (x, y, w, h) => drawShiftlyIcon(x, y, w, h, false));
fs.writeFileSync(path.join(process.cwd(), 'public', 'favicon-16x16.png'), fav16);

console.log('Icons generated successfully.');
