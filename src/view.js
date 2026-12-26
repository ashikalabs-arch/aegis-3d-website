import { ImageBitmapLoader } from "three";

// ---- light: what a phone can hold. An iPhone killed the tab while it loaded ("A problem repeatedly
// occurred"): the page held about 1.5 GB on the graphics chip, the gods' drawings at 4096 x 4096 alone about 510 MB.
// On a phone (or a tablet: a finger is its main pointer) every picture is held at 1600 px at most, the 3D models'
// drawings are made that small as they arrive so the full-size copy is let go, and the shadows and the change's
// holding pictures are lighter (temple.js, cover.js, change.js). A computer is untouched; ?light shows it there.
export const LIGHT = matchMedia("(pointer: coarse)").matches || new URLSearchParams(location.search).has("light");
export const LIGHT_MAX = 1600;
// a phone held upright: the page is laid out for the window there, not for the painting (src/phone-layout.css holds the
// same query; checked once, as the page opens)
export const PHONE_QUERY = "(orientation: portrait) and (max-width: 600px)";
export const PHONE = matchMedia(PHONE_QUERY).matches;
// three.js shrinks every picture larger than the renderer's maxTextureSize as it hands it to the graphics chip
export function lighten(renderer) {
  if (LIGHT) renderer.capabilities.maxTextureSize = Math.min(renderer.capabilities.maxTextureSize, LIGHT_MAX);
  return renderer;
}
if (LIGHT) {
  // the models' drawings come as ImageBitmaps (GLTFLoader), which stay whole in memory beside what the chip holds:
  // each is redrawn at LIGHT_MAX as it arrives and the large one is closed
  const load = ImageBitmapLoader.prototype.load;
  ImageBitmapLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const options = this.options;
    return load.call(this, url, (bitmap) => {
      const s = LIGHT_MAX / Math.max(bitmap.width, bitmap.height);
      if (!(s < 1)) { onLoad?.(bitmap); return; }
      const w = Math.round(bitmap.width * s), h = Math.round(bitmap.height * s);
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      const pen = canvas.getContext("2d"); pen.imageSmoothingQuality = "high"; pen.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      // (already the right way up: only the first decode turns it)
      createImageBitmap(canvas, { premultiplyAlpha: options.premultiplyAlpha || "default", colorSpaceConversion: "none" })
        .then((small) => { canvas.width = canvas.height = 0; onLoad?.(small); }, (e) => onError?.(e));
    }, onProgress, onError);
  };
}

// The window's height, as the whole page lays itself out by it.
// On a phone Safari's bars shrink as the page scrolls down and come back as it scrolls up; window.innerHeight follows
// them, so a page sized from it changes size in the middle of a scroll and everything on it jumps. CSS's vh does not
// follow them: it is always the tallest the window gets, with the bars tucked away. The page is laid out in vh, so
// the code takes that same height, from one probe 100lvh tall. On a computer the two are the same number.
// The stage is pinned to the window's top, so whatever the bars cover when they are out is at its foot.
const probe = document.createElement("div");
probe.setAttribute("aria-hidden", "true");
probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
document.documentElement.appendChild(probe);

let high = 0, seenW = -1, seenH = -1;
// measured again only when the window's own size has changed since the last look (cheap to ask every frame)
export function viewHigh() {
  if (window.innerWidth !== seenW || window.innerHeight !== seenH) {
    seenW = window.innerWidth; seenH = window.innerHeight;
    high = probe.getBoundingClientRect().height || window.innerHeight;
  }
  return high;
}
