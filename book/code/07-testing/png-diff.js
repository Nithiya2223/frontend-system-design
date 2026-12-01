// png-diff.js: decode two PNG screenshots and count the pixels that differ. A teaching version of what pixelmatch and Playwright do.
const zlib = require('zlib');
function decode(buf) {                                              // 8-bit RGB or RGBA, not interlaced: what browsers produce
  let pos = 8, width, height, channels, idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('latin1', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); channels = data[9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = width * channels, out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x += 1) {
      const a = x >= channels ? out[y * stride + x - channels] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= channels && y ? out[(y - 1) * stride + x - channels] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * stride + x] = (line[x] + pred) & 255;
    }
  }
  return { width, height, channels, data: out };
}
function diff(a, b, tolerance = 0) {                                // tolerance: the largest difference in any colour channel that still counts as "the same"
  if (a.width !== b.width || a.height !== b.height) return { sizeChanged: true, changed: a.width * a.height, percent: 100 };
  let changed = 0, minX = a.width, minY = a.height, maxX = 0, maxY = 0;
  for (let y = 0; y < a.height; y += 1) for (let x = 0; x < a.width; x += 1) {
    let d = 0; for (let c = 0; c < 3; c += 1) d = Math.max(d, Math.abs(a.data[(y * a.width + x) * a.channels + c] - b.data[(y * b.width + x) * b.channels + c]));
    if (d > tolerance) { changed += 1; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }
  return { changed, percent: (changed / (a.width * a.height)) * 100, box: changed ? `${minX},${minY} to ${maxX},${maxY}` : '-' };
}
module.exports = { decode, diff };
