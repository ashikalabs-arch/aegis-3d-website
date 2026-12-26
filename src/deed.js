// The warranty's engraved border, the kind banknotes and share certificates carry: a chain of rosettes drawn by
// one continuous wave, several times over, each a little turned. Worked out here and written once into the page's SVG.
export function drawDeed(svg) {
  const W = 1500, H = 1000, IN = 58, LINES = 16;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const x0 = IN, y0 = IN, w = W - IN * 2, h = H - IN * 2, round = 2 * (w + h), WAVES = 50;
  const along = (d) => { d = ((d % round) + round) % round; if (d < w) return [x0 + d, y0, 0, -1]; d -= w; if (d < h) return [x0 + w, y0 + d, 1, 0]; d -= h; if (d < w) return [x0 + w - d, y0 + h, 0, 1]; d -= w; return [x0, y0 + h - d, -1, 0]; };
  let paths = "";
  for (let l = 0; l < LINES; l++) {
    let path = "";
    for (let i = 0; i <= 3000; i++) {
      const d = (i / 3000) * round, [x, y, nx, ny] = along(d), a = (d / round) * Math.PI * 2 * WAVES, turn = (Math.floor(l / 2) / (LINES / 2)) * Math.PI * 0.8, side = l % 2 ? 1 : -1; // every line has its mirror, so they braid
      const out = side * (Math.sin(a + turn) * 15 + Math.sin(a * 3 + turn) * 5);
      path += `${i ? "L" : "M"}${(x + nx * out).toFixed(1)} ${(y + ny * out).toFixed(1)}`;
    }
    paths += `<path d="${path}Z"/>`;
  }
  // a faint rosette behind the words
  let rose = "";
  for (let l = 0; l < 9; l++) { let path = ""; for (let i = 0; i <= 720; i++) { const a = (i / 720) * Math.PI * 2, r = 250 + 62 * Math.sin(a * 12 + (l / 9) * Math.PI * 2) + 34 * Math.sin(a * 24 - (l / 9) * Math.PI * 2); path += `${i ? "L" : "M"}${(W / 2 + Math.cos(a) * r * 1.5).toFixed(1)} ${(H / 2 + Math.sin(a) * r).toFixed(1)}`; } rose += `<path d="${path}Z"/>`; }
  svg.innerHTML = `<g fill="none" stroke="#b9772c" stroke-width="0.9">${paths}<rect x="${IN + 34}" y="${IN + 34}" width="${w - 68}" height="${h - 68}" stroke-width="2"/><rect x="${IN - 32}" y="${IN - 32}" width="${w + 64}" height="${h + 64}" stroke-width="2"/></g><g fill="none" stroke="#b9772c" stroke-width="1" opacity="0.17">${rose}</g>`;
}
