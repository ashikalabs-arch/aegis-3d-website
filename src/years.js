// The warranty's fifty years, run off behind the wax seal while it turns in the air: a giant counter, 2026 to 2076.
// It goes as the seal goes: quickly on the way up, slowly while the seal hangs near, faster and faster as it falls, and
// it stops dead on 2076 as the seal strikes. "Good until" on the sheet runs with it. Everything comes from the scroll's position, so it runs back too.
const FIRST = 2026, LAST = 2076;

export function makeYears(place) { // place: the stretch of the page that holds the year and the sheet
  const box = place.querySelector(".years"), [tens, ones] = box.querySelectorAll(".reel i"), until = place.querySelector(".until");
  let high = 1, told = 0, shown = false, at = -1;
  const roll = (strip, v) => { strip.style.transform = `translate3d(0, ${(-(((v % 10) + 10) % 10) / 11 * 100).toFixed(3)}%, 0)`; };
  return {
    measure() { high = box.offsetHeight; at = -1; },
    // b, c: how far the seal has hung near and come down (0..1 each); u: windows before the landing;
    // top: where this stretch of the page begins in the window, vh: the window's height
    draw({ b, c, u, top, vh }) {
      const on = u > -1.45 && u < 1.1;
      if (on !== shown) { shown = on; box.style.visibility = on ? "visible" : "hidden"; }
      if (!on) return;
      // it comes in with the page, right under the house; then it lags behind the page a little, so that the sheet rises
      // over it; and from the landing on it is the page's again
      const FROM = -0.8, y0 = 0.66, y1 = 0.285;
      let y = y0 - (u - FROM);
      if (u > 0) y = y1 - u;
      else if (u > FROM) { const t = (u - FROM) / -FROM, t2 = t * t, t3 = t2 * t; y = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * FROM + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * FROM; }
      box.style.transform = `translate3d(0, ${(y * vh - high / 2 - top).toFixed(1)}px, 0)`;
      const in_ = Math.min(1, Math.max(0, (u + 1.24) / 0.2)); // it begins to run as its figures come into the window
      const year = c >= 1 ? LAST : FIRST + 10 * in_ * (2 - in_) + 6 * b + (LAST - FIRST - 16) * (0.25 * c + 0.75 * c * c);
      if (Math.abs(year - at) < 0.002) return;
      at = year;
      const one = year % 10; // the tens turn over while the ones go from 9 to 0, as on a counter
      roll(ones, one); roll(tens, Math.floor((year % 100) / 10) + Math.max(0, one - 9));
      const whole = Math.floor(year + 0.001);
      if (whole !== told) { told = whole; until.textContent = whole; }
    },
  };
}
