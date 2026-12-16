// Draws the tray icon: an upright battery filled to its current health.
// It is drawn in code because the fill and color depend on the reading.

const zlib = require('node:zlib');

const COLORS = {
  good: [10, 172, 35],
  worn: [251, 179, 21],
  wornOut: [220, 60, 61],
  unknown: [140, 140, 140],
};

const SAMPLES = 4; // Per axis, for smooth corners.

/**
 * @param {object} options
 * @param {number | null} options.health 0 to 100
 * @param {keyof typeof COLORS} options.grade
 * @param {number[]} options.outline RGB color of the battery outline
 * @param {boolean} [options.monochrome] Draw the fill in the outline color
 * @param {number} options.size Width and height in pixels
 * @returns {Buffer} PNG file contents
 */
function drawTrayIcon({ health, grade, outline, monochrome = false, size }) {
  // The design is 16 units wide. Every edge is rounded to a whole pixel,
  // because at this size a half-covered pixel looks like a smudge.
  const px = (units) => Math.max(1, Math.round((units * size) / 16));
  const line = px(1.1);
  const mirrored = (left, top, bottom, radius) => ({ left, top, right: size - left, bottom, radius });
  const inset = (box, by, radius) => mirrored(box.left + by, box.top + by, box.bottom - by, radius);

  const cap = mirrored(px(6), 0, px(2), 0);
  const body = mirrored(px(2), px(1), size, px(2.5));
  const hollow = inset(body, line, px(2.5) - line);
  const fill = inset(body, 2 * line, 0);
  // Keep at least a sliver so a nearly dead battery doesn't look like a blank icon.
  const level = health === null ? 0 : Math.max(1, Math.round(((fill.bottom - fill.top) * health) / 100));
  fill.top = fill.bottom - level;
  const fillColor = monochrome ? outline : COLORS[grade];

  const colorAt = (x, y) => {
    if (level && inside(fill, x, y)) return fillColor;
    if (inside(hollow, x, y)) return null;
    return inside(body, x, y) || inside(cap, x, y) ? outline : null;
  };

  const pixels = Buffer.alloc(size * size * 4);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const sum = [0, 0, 0];
      let hits = 0;
      for (let i = 0; i < SAMPLES * SAMPLES; i++) {
        const x = column + ((i % SAMPLES) + 0.5) / SAMPLES;
        const y = row + (Math.floor(i / SAMPLES) + 0.5) / SAMPLES;
        const color = colorAt(x, y);
        if (!color) continue;
        hits++;
        color.forEach((value, channel) => (sum[channel] += value));
      }
      if (!hits) continue;
      const at = (row * size + column) * 4;
      sum.forEach((value, channel) => (pixels[at + channel] = Math.round(value / hits)));
      pixels[at + 3] = Math.round((hits / SAMPLES ** 2) * 255);
    }
  }
  return encodePng(pixels, size);
}

function inside({ left, top, right, bottom, radius }, x, y) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const dx = Math.max(left + radius - x, x - (right - radius), 0);
  const dy = Math.max(top + radius - y, y - (bottom - radius), 0);
  return dx * dx + dy * dy <= radius * radius;
}

function encodePng(rgba, size) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6], 8); // 8 bits per channel, RGBA

  const stride = size * 4;
  const rows = Buffer.alloc((stride + 1) * size); // Each row starts with filter type 0.
  for (let row = 0; row < size; row++) {
    rgba.copy(rows, row * (stride + 1) + 1, row * stride, (row + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([length, body, checksum]);
}

module.exports = { drawTrayIcon };
