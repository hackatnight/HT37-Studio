/* Hand-sprite (type 1 widget) PA encoder — our own implementation, reverse engineered from the format itself.
 * Format facts (verified on 980 of 995 distinct hand sprites in 351 faces):
 *   - header: 'PA', 00, alpha, w(u16), h(u16), 0x1E, es, bias(u16), 4 zero bytes. 0x1E in byte 8 marks "hand".
 *   - pixels are a flat stream laid out 31 px wide; image is cut into bands of 31 rows; bands = ceil(h/30).
 *   - index table has bands+1 entries (es bytes each): entry k = (byteOffsetOfBand_k - bias*k) mod 2^(8*es);
 *     last entry = end of the stream. bias = floor(streamBytes / (bands+1)).
 *   - tokens are the normal PA tokens (delta / run / literal) and never cross a band edge in vendor files.
 * Only widths <= 31 are supported (that is what the vendor hands use). */
(function () {
  'use strict';
  window.encodePAHand = function (rgba, w, h, alpha = true) {
    if (w < 1 || w > 31) throw new Error('hand width must be 1..31 px');
    const bands = Math.ceil(h / 30), rows = bands * 31, nt = bands + 1;
    const pad = new Uint8ClampedArray(31 * rows * 4);           // transparent padding
    for (let y = 0; y < h; y++) pad.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * 31 * 4);
    const base = window.encodePA(pad, 31, rows, !!alpha, 2);     // row based tokens never cross a row, so never a band
    const bdv = new DataView(base.buffer, base.byteOffset), bBias = bdv.getUint16(10, true);
    const rowStart = (r) => (bdv.getUint16(16 + r * 2, true) + bBias * r) & 0xffff;
    const dataOff = 16 + (rows + 1) * 2, dataLen = base.length - dataOff;
    const starts = []; for (let b = 0; b < bands; b++) starts.push(rowStart(b * 31)); starts.push(dataLen);
    const bias = Math.floor(dataLen / nt) & 0xffff;
    const out = new Uint8Array(16 + nt * 2 + dataLen), dv = new DataView(out.buffer);
    out[0] = 0x50; out[1] = 0x41; out[3] = alpha ? 1 : 0; dv.setUint16(4, w, true); dv.setUint16(6, h, true);
    out[8] = 0x1e; out[9] = 2; dv.setUint16(10, bias, true);
    for (let k = 0; k < nt; k++) dv.setUint16(16 + k * 2, (starts[k] - bias * k) & 0xffff, true);
    out.set(base.subarray(dataOff), 16 + nt * 2);
    return out;
  };
})();
