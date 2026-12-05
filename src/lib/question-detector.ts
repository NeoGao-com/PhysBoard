import type Tesseract from "tesseract.js";
import type { PdfTextLine } from "./pdf-import";
import {
  detectLayoutWithOnnx,
  NOISE_LAYOUT_LABELS,
  TEXT_BLOCK_LABELS,
  VISUAL_ATTACHMENT_LABELS,
  warmupDocLayoutSession,
  type LayoutRegion,
} from "./doclayout-onnx";

export interface DetectedQuestionBox {
  id: string;
  label: string;
  /** Normalized 0..1 coordinates relative to image width & height */
  x: number;
  y: number;
  w: number;
  h: number;
  selected: boolean;
  source: "ai" | "text" | "ocr" | "visual";
}

interface NormBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function stripLeadingNoise(text: string): string {
  return text.trim().replace(/^[^a-zA-Z0-9\u00C0-\u1EF9]+/, "").trim();
}

// Primary question header matcher ("Câu 1", "Cdu 2", "Cầu 3", "Oâu 4", "Ví dụ 5", "VD 6", "Question 7")
const HEADER_QUESTION_RE =
  /^(?:(?:[cgo0e][aâăáàảãạấầẩẫậeêéèẻẽẹiíìoóò][uưúùủũụứừửữựnv0o]|c[dđ][uưúùủũụứừửữựn]|c[aâăáàảãạấầẩẫậ]u)(?:\s*h[oỏóòõọ]i)?|v[iíìỉĩị1l|]\s*[dđ][uưúùủũụứừửữự]|vd|question|problem|ex)\s*([0-9Il|OoSB]{1,3})\s*(?:[:.;,)\-–—]|$|\s)/i;
// Fallback when hollow-font question digit is mangled into arbitrary non-whitespace token before ':' (e.g. "Câu ?:")
const HEADER_QUESTION_COLON_RE =
  /^(?:(?:[cgo0e][aâăáàảãạấầẩẫậeêéèẻẽẹiíìoóò][uưúùủũụứừửữựnv0o]|c[dđ][uưúùủũụứừửữựn])(?:\s*h[oỏóòõọ]i)?|v[iíìỉĩị1l|]\s*[dđ][uưúùủũụứừửữự])\s*([^\s:]{1,3})\s*:/i;
// Secondary header matcher ("Bài 1", "Bài tập 2") — used ONLY when no "Câu/VD" exists on page & not a doc footer/title
const HEADER_EXERCISE_RE = /^(?:b[aàáảãạ]i(?:\s*t[aâậ]p)?)\s*([0-9Il|]{1,3})\s*(?:[:.)\-–—]|$|\s)/i;
const HEADER_NUMBERED_RE = /^(\d{1,2})\s*[.)]\s+\S/;
const CHOICE_LINE_RE = /^(?:[A-DĐ]|I[DĐ]|[0O](?=\s*[.),:]))\s*[.),:]\s*\S/;
const LAST_CHOICE_RE = /(?:^|\s)[DĐ]\s*[.),:]\s*\S/;
const MULTI_CHOICE_INLINE_RE = /(?:^|\s)[A-DĐ]\s*[.)].*\s+[A-DĐ]\s*[.)]/;
const FOOTER_NOISE_RE =
  /(?:page\s*\d+\s*(?:of|\/)\s*\d+|trang\s*\d+(?:\s*(?:\/|trên)\s*\d+)?|https?:\/\/\S+|[\w.-]+\.(?:com|vn|net|org|edu)|thuvienhoclieu|taisachonthi|toanmath|mapstudy|l[aậ]p\s*tr[iì]nh\s*t[uư]\s*duy|phi[eế]u\s*c[aâ]u\s*h[oỏ]i|^\s*\d{1,3}\s*$)/i;
const SECTION_BANNER_RE =
  /^[^a-zA-Z0-9\u00C0-\u1EF9]*(?:ph[aầ]n\s*(?:[ivx]+|\d+)|tr[aắ]c\s*nghi[eệ]m|t[uự]\s*lu[aậ]n|b[aà]i\s*t[aậ]p\s*v[eề]\s*nh[aà]|v[ií]\s*d[uụ]\s*minh\s*h[oọ]a|d[aạ]ng\s*\d+|đ[eề]\s*(?:thi|ki[eể]m\s*tra|[oô]n\s*t[aậ]p)|s[oở]\s*gi[aá]o\s*d[uụ]c|m[aã]\s*đ[eề]|h[oọ]\s*v[aà]\s*t[eê]n|l[oớ]p\s*[:.]|b[aà]i\s*\d+\s*[:.\-–—]\s*[A-ZÀ-Ỹ\s]{6,}|v[aậ]t\s*l[yý]\s*\d+|to[aá]n\s*\d+|h[oó]a\s*h[oọ]c\s*\d+)/i;
const INLINE_BANNER_RE = /(?:b[aà]i\s*t[aậ]p\s*v[eề]\s*nh[aà]|v[ií]\s*d[uụ]\s*minh\s*h[oọ]a)/i;

function isSectionBannerLine(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return SECTION_BANNER_RE.test(trimmed) || (trimmed.length <= 50 && INLINE_BANNER_RE.test(trimmed));
}

function isAllCapsHeadingLine(text: string): boolean {
  const t = text.trim();
  if (t.length < 4) return false;
  if (/(?:^|\b)(?:c[aâ]u|b[aà]i|v[ií]\s*d[uụ]|vd|question|problem)\s*\d+/i.test(t)) return false;
  return t === t.toUpperCase() && /[A-ZÀ-Ỹ]{3,}/.test(t);
}

interface InkAnalysis {
  width: number;
  height: number;
  inkThreshold: number;
  rowInk: Float32Array;
  luma: Uint8Array;
  ignoredCols: Uint8Array;
  contentMinXNorm: number;
  contentMaxXNorm: number;
  topBannerBottomNorm: number;
}

function analyzeImageInk(imgEl: HTMLImageElement): InkAnalysis | null {
  const natW = imgEl.naturalWidth || imgEl.width;
  const natH = imgEl.naturalHeight || imgEl.height;
  if (!natW || !natH) return null;

  const targetW = Math.min(720, natW);
  const scale = targetW / natW;
  const w = Math.max(1, Math.round(targetW));
  const h = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(imgEl, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const luma = new Uint8Array(w * h);
  const hist = new Uint32Array(256);

  const xStart = Math.floor(w * 0.03);
  const xEnd = Math.ceil(w * 0.97);
  const yStart = Math.floor(h * 0.03);
  const yEnd = Math.ceil(h * 0.97);
  let sampleCount = 0;

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const pIdx = (rowOff + x) * 4;
      const lum = Math.round(
        0.299 * data[pIdx] + 0.587 * data[pIdx + 1] + 0.114 * data[pIdx + 2]
      );
      luma[rowOff + x] = lum;
      if (x >= xStart && x < xEnd && y >= yStart && y < yEnd) {
        hist[lum]++;
        sampleCount++;
      }
    }
  }

  // Estimate dominant paper background brightness at ~72nd percentile (handles gray/cream scans)
  let bgLuma = 250;
  if (sampleCount > 0) {
    const targetRank = Math.floor(sampleCount * 0.72);
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= targetRank) {
        bgLuma = v;
        break;
      }
    }
  }

  // Ink must be noticeably darker than paper background (filters gray paper & faint watermarks)
  const inkThreshold = Math.min(224, Math.max(92, bgLuma - 36));
  const ignoredCols = new Uint8Array(w);
  const scanHeight = Math.max(1, yEnd - yStart);
  const leftZoneLimit = Math.floor(w * 0.14);
  const rightZoneStart = Math.ceil(w * 0.86);

  // Detect continuous vertical photocopy border lines & book-spine shadows in outer 14% margins.
  // Require both high density (>58%) AND a long contiguous vertical run (>=25% of page height)
  // so left-aligned text columns ("Câu 1", "A.", "B.", "C.", "D.") are NEVER mistaken for borders.
  let lastLeftBorder = -1;
  let firstRightBorder = -1;
  for (let x = 0; x < w; x++) {
    if (x >= leftZoneLimit && x <= rightZoneStart) continue;
    let colDark = 0;
    let curRun = 0;
    let maxRun = 0;
    let gapAllowance = 0;
    for (let y = yStart; y < yEnd; y++) {
      if (luma[y * w + x] < inkThreshold) {
        colDark++;
        curRun += 1 + gapAllowance;
        gapAllowance = 0;
        if (curRun > maxRun) maxRun = curRun;
      } else if (curRun > 0 && gapAllowance < 2) {
        gapAllowance++;
      } else {
        curRun = 0;
        gapAllowance = 0;
      }
    }
    if (colDark / scanHeight > 0.58 && maxRun / scanHeight >= 0.25) {
      const padLo = Math.max(0, x - 3);
      const padHi = Math.min(w - 1, x + 3);
      for (let k = padLo; k <= padHi; k++) {
        ignoredCols[k] = 1;
      }
      if (x < leftZoneLimit) {
        lastLeftBorder = Math.max(lastLeftBorder, padHi);
      } else if (x > rightZoneStart) {
        firstRightBorder = firstRightBorder === -1 ? padLo : Math.min(firstRightBorder, padLo);
      }
    }
  }

  // Mask everything outside vertical photocopy borders (strips adjacent-page stray glyphs like "ác", "im", "đ")
  if (lastLeftBorder >= 0) {
    for (let x = 0; x <= lastLeftBorder; x++) ignoredCols[x] = 1;
  }
  if (firstRightBorder >= 0) {
    for (let x = firstRightBorder; x < w; x++) ignoredCols[x] = 1;
  }

  const contentMinXNorm = lastLeftBorder >= 0 ? Math.max(0.015, (lastLeftBorder + 1) / w) : 0.015;
  const contentMaxXNorm = firstRightBorder >= 0 ? Math.min(0.985, firstRightBorder / w) : 0.985;

  const rowInk = new Float32Array(h);
  let validCols = 0;
  for (let x = xStart; x < xEnd; x++) {
    if (!ignoredCols[x]) validCols++;
  }
  const scanSpan = Math.max(1, validCols);

  for (let y = 0; y < h; y++) {
    let dark = 0;
    const rowOff = y * w;
    for (let x = xStart; x < xEnd; x++) {
      if (!ignoredCols[x] && luma[rowOff + x] < inkThreshold) {
        dark++;
      }
    }
    rowInk[y] = dark / scanSpan;
  }

  // Detect dark raster page header banner bars (e.g. white-on-gray MAPSTUDY / textbook bars) in top 9%
  const topScanLimit = Math.floor(h * 0.09);
  let topBannerBottomNorm = 0;
  let runStart = -1;
  for (let y = 0; y <= topScanLimit; y++) {
    if (rowInk[y] > 0.30) {
      if (runStart === -1) runStart = y;
    } else if (runStart !== -1) {
      if (y - runStart >= 3) {
        topBannerBottomNorm = Math.min(0.10, (y + 3) / h);
      }
      runStart = -1;
    }
  }
  if (runStart !== -1 && topScanLimit + 1 - runStart >= 3) {
    topBannerBottomNorm = Math.min(0.10, (topScanLimit + 3) / h);
  }

  return {
    width: w,
    height: h,
    inkThreshold,
    rowInk,
    luma,
    ignoredCols,
    contentMinXNorm,
    contentMaxXNorm,
    topBannerBottomNorm,
  };
}

/**
 * Applies a fast 3x3 unsharp mask and cleans near-white paper pixels directly on a canvas
 * so blurry or low-contrast cropped questions look crisp on the whiteboard.
 */
export function sharpenCanvasInPlace(canvas: HTMLCanvasElement, strength = 0.6): void {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 3 || h < 3) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const dst = imgData.data;
  const src = new Uint8ClampedArray(dst);
  const s = Math.max(0, Math.min(1.5, strength));
  const centerW = 1 + 4 * s;
  const rowStride = w * 4;

  for (let y = 0; y < h; y++) {
    const isBorderY = y === 0 || y === h - 1;
    const rowOff = y * rowStride;
    for (let x = 0; x < w; x++) {
      const p = rowOff + x * 4;
      let r: number;
      let g: number;
      let b: number;
      if (isBorderY || x === 0 || x === w - 1) {
        r = src[p];
        g = src[p + 1];
        b = src[p + 2];
      } else {
        const up = p - rowStride;
        const dn = p + rowStride;
        const lt = p - 4;
        const rt = p + 4;
        r = Math.min(255, Math.max(0, Math.round(src[p] * centerW - (src[up] + src[dn] + src[lt] + src[rt]) * s)));
        g = Math.min(255, Math.max(0, Math.round(src[p + 1] * centerW - (src[up + 1] + src[dn + 1] + src[lt + 1] + src[rt + 1]) * s)));
        b = Math.min(255, Math.max(0, Math.round(src[p + 2] * centerW - (src[up + 2] + src[dn + 2] + src[lt + 2] + src[rt + 2]) * s)));
      }
      if (r >= 238 && g >= 238 && b >= 238) {
        r = 255;
        g = 255;
        b = 255;
      }
      dst[p] = r;
      dst[p + 1] = g;
      dst[p + 2] = b;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Produces an illumination-normalized, sharpened canvas for Tesseract OCR so blurry photos,
 * shadows, gray paper backgrounds, and diagonal watermarks disappear before recognition.
 */
function buildOcrCanvas(
  imgEl: HTMLImageElement,
  aggressive = false
): HTMLCanvasElement | null {
  const natW = imgEl.naturalWidth || imgEl.width;
  const natH = imgEl.naturalHeight || imgEl.height;
  if (!natW || !natH) return null;

  const targetW = aggressive
    ? Math.min(1480, Math.max(1100, Math.round(natW * 1.35)))
    : Math.min(1180, Math.max(820, natW));
  const scale = targetW / natW;
  const w = Math.max(1, Math.round(targetW));
  const h = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imgEl, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const n = w * h;
  const luma = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    luma[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
  }

  // 2D Integral Image for O(W*H) local background illumination estimation
  const stride = w + 1;
  const sat = new Float64Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const srcRow = y * w;
    const dstRow = (y + 1) * stride;
    const prevRow = y * stride;
    for (let x = 0; x < w; x++) {
      rowSum += luma[srcRow + x];
      sat[dstRow + x + 1] = sat[prevRow + x + 1] + rowSum;
    }
  }

  const radius = aggressive ? 22 : 16;
  const norm = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const y1 = Math.max(0, y - radius);
    const y2 = Math.min(h - 1, y + radius);
    const rTop = y1 * stride;
    const rBot = (y2 + 1) * stride;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - radius);
      const x2 = Math.min(w - 1, x + radius);
      const boxSum = sat[rBot + x2 + 1] - sat[rTop + x2 + 1] - sat[rBot + x1] + sat[rTop + x1];
      const boxArea = (x2 - x1 + 1) * (y2 - y1 + 1);
      const bg = boxSum / boxArea;
      const idx = rowOff + x;
      const val = (luma[idx] / Math.max(20, bg)) * 255;
      norm[idx] = val < 0 ? 0 : val > 255 ? 255 : val;
    }
  }

  // 4-neighbor morphological dark-dilation to fill hollow/outline photocopied headers (e.g. Câu 6/7/8, A./B./C./D.)
  const thickenBlend = aggressive ? 0.72 : 0.32;
  const thick = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const isBorderY = y === 0 || y === h - 1;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x;
      if (isBorderY || x === 0 || x === w - 1) {
        thick[idx] = norm[idx];
      } else {
        const minN = Math.min(
          norm[idx],
          norm[idx - 1],
          norm[idx + 1],
          norm[idx - w],
          norm[idx + w]
        );
        thick[idx] = norm[idx] * (1 - thickenBlend) + minN * thickenBlend;
      }
    }
  }

  // Second hollow-font dilation pass when aggressive=true to fill 2-3px wide outline strokes completely
  let sharpInput = thick;
  if (aggressive) {
    const thick2 = new Float32Array(n);
    const blend2 = 0.55;
    for (let y = 0; y < h; y++) {
      const isBorderY = y === 0 || y === h - 1;
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        const idx = rowOff + x;
        if (isBorderY || x === 0 || x === w - 1) {
          thick2[idx] = thick[idx];
        } else {
          const minN = Math.min(
            thick[idx],
            thick[idx - 1],
            thick[idx + 1],
            thick[idx - w],
            thick[idx + w]
          );
          thick2[idx] = thick[idx] * (1 - blend2) + minN * blend2;
        }
      }
    }
    sharpInput = thick2;
  }

  // 3x3 Unsharp mask + soft contrast ramp (preserves anti-aliased strokes for Tesseract LSTM)
  const sharpStrength = aggressive ? 0.55 : 0.35;
  const centerW = 1 + 4 * sharpStrength;
  const darkCut = aggressive ? 215 : 205;
  const blackFloor = darkCut - 38;
  const whiteCut = aggressive ? 242 : 238;
  const invSpan = 255 / Math.max(1, whiteCut - blackFloor);

  for (let y = 0; y < h; y++) {
    const isBorderY = y === 0 || y === h - 1;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const idx = rowOff + x;
      let val = sharpInput[idx];
      if (!isBorderY && x > 0 && x < w - 1) {
        val =
          sharpInput[idx] * centerW -
          (sharpInput[idx - w] + sharpInput[idx + w] + sharpInput[idx - 1] + sharpInput[idx + 1]) *
            sharpStrength;
        if (val < 0) val = 0;
        else if (val > 255) val = 255;
      }

      let gray: number;
      if (val <= blackFloor) {
        gray = 0;
      } else if (val >= whiteCut) {
        gray = 255;
      } else {
        gray = Math.round((val - blackFloor) * invSpan);
      }

      const p = idx * 4;
      d[p] = gray;
      d[p + 1] = gray;
      d[p + 2] = gray;
      d[p + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Finds the exact horizontal blank valley between upperNormY and lowerNormY using the pixel
 * row-ink histogram. Prevents adjacent question boxes from ever clipping the previous
 * question's A./B./C./D. answer row.
 */
function findValleySplitY(
  analysis: InkAnalysis | null,
  upperNormY: number,
  lowerNormY: number
): number {
  const safeUpper = Math.max(0, Math.min(1, upperNormY));
  const safeLower = Math.max(safeUpper, Math.min(1, lowerNormY));
  if (!analysis || safeLower - safeUpper <= 0.002) {
    return (safeUpper + safeLower) * 0.5;
  }

  const { height: h, rowInk } = analysis;
  const yMin = Math.max(0, Math.min(h - 1, Math.floor(safeUpper * h)));
  const yMax = Math.max(yMin, Math.min(h - 1, Math.ceil(safeLower * h)));
  if (yMax <= yMin) return (safeUpper + safeLower) * 0.5;

  // Locate the widest contiguous blank band (rowInk <= 0.004)
  let bestStart = -1;
  let bestEnd = -1;
  let curStart = -1;

  for (let y = yMin; y <= yMax; y++) {
    if (rowInk[y] <= 0.004) {
      if (curStart === -1) curStart = y;
    } else if (curStart !== -1) {
      const len = y - 1 - curStart;
      if (bestStart === -1 || len > bestEnd - bestStart) {
        bestStart = curStart;
        bestEnd = y - 1;
      }
      curStart = -1;
    }
  }
  if (curStart !== -1) {
    const len = yMax - curStart;
    if (bestStart === -1 || len > bestEnd - bestStart) {
      bestStart = curStart;
      bestEnd = yMax;
    }
  }

  if (bestStart !== -1 && bestEnd >= bestStart) {
    return ((bestStart + bestEnd) * 0.5 + 0.5) / h;
  }

  // No purely blank row found (very tight spacing or faint scan noise): pick global minimum ink
  let minVal = Infinity;
  let minY = Math.round((yMin + yMax) * 0.5);
  for (let y = yMin; y <= yMax; y++) {
    if (rowInk[y] < minVal) {
      minVal = rowInk[y];
      minY = y;
    }
  }
  return (minY + 0.5) / h;
}

function trimBoxToInk(
  analysis: InkAnalysis,
  normBox: NormBox,
  clampBounds?: { minNormY?: number; maxNormY?: number }
): NormBox {
  const { width: w, height: h, luma, inkThreshold, ignoredCols, contentMinXNorm, contentMaxXNorm } =
    analysis;
  const minBoundY = clampBounds?.minNormY ?? 0;
  const maxBoundY = clampBounds?.maxNormY ?? 1;

  const clampedTop = Math.max(minBoundY, normBox.y);
  const clampedBottom = Math.min(maxBoundY, normBox.y + normBox.h);

  const x0 = Math.max(Math.floor(w * contentMinXNorm), Math.floor(normBox.x * w));
  const y0 = Math.max(0, Math.min(h - 1, Math.ceil(clampedTop * h)));
  const x1 = Math.min(Math.ceil(w * contentMaxXNorm) - 1, Math.ceil((normBox.x + normBox.w) * w));
  const y1 = Math.max(y0, Math.min(h - 1, Math.floor(clampedBottom * h)));

  let minX = w;
  let maxX = -1;
  let minY = h;
  let maxY = -1;

  for (let y = y0; y <= y1; y++) {
    const rowOff = y * w;
    let darkInRow = 0;
    let rowMinX = w;
    let rowMaxX = -1;
    for (let x = x0; x <= x1; x++) {
      if (ignoredCols[x]) continue;
      if (luma[rowOff + x] < inkThreshold) {
        darkInRow++;
        if (x < rowMinX) rowMinX = x;
        if (x > rowMaxX) rowMaxX = x;
      }
    }
    if (darkInRow >= 2) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (rowMinX < minX) minX = rowMinX;
      if (rowMaxX > maxX) maxX = rowMaxX;
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      x: normBox.x,
      y: clampedTop,
      w: normBox.w,
      h: Math.max(0.02, clampedBottom - clampedTop),
    };
  }

  const padX = Math.max(5, Math.round(w * 0.014));
  const padY = Math.max(4, Math.round(h * 0.008));

  const nx0 = Math.max(0, (minX - padX) / w);
  const ny0 = Math.max(minBoundY, (minY - padY) / h);
  const nx1 = Math.min(1, (maxX + padX) / w);
  const ny1 = Math.min(maxBoundY, (maxY + padY) / h);

  return {
    x: nx0,
    y: ny0,
    w: Math.max(0.05, nx1 - nx0),
    h: Math.max(0.02, ny1 - ny0),
  };
}

function normalizeQuestionNumberToken(rawNum: string): string {
  return rawNum
    .replace(/[Il|]/g, "1")
    .replace(/[Oo]/g, "0")
    .replace(/S/g, "5")
    .replace(/B/g, "8");
}

function isInsideNoiseRegion(line: PdfTextLine, noiseRegions: LayoutRegion[]): boolean {
  const cx = (line.normLeft + line.normRight) * 0.5;
  const cy = (line.normTop + line.normBottom) * 0.5;
  for (const r of noiseRegions) {
    if (cx >= r.x - 0.02 && cx <= r.x + r.w + 0.02 && cy >= r.y - 0.008 && cy <= r.y + r.h + 0.008) {
      return true;
    }
  }
  return false;
}

function findRegionForLine(line: PdfTextLine, regions: LayoutRegion[]): LayoutRegion | null {
  const cy = (line.normTop + line.normBottom) * 0.5;
  const cx = (line.normLeft + line.normRight) * 0.5;
  let best: LayoutRegion | null = null;
  let bestScore = -1;
  for (const r of regions) {
    if (
      TEXT_BLOCK_LABELS.has(r.label) &&
      cy >= r.y - 0.008 &&
      cy <= r.y + r.h + 0.008 &&
      cx >= r.x - 0.03 &&
      cx <= r.x + r.w + 0.03
    ) {
      if (r.score > bestScore) {
        bestScore = r.score;
        best = r;
      }
    }
  }
  return best;
}

interface AnchorCandidate {
  lineIdx: number;
  qNum: number | null;
  normTop: number;
  explicit: boolean;
}

function collectQuestionAnchors(
  usable: PdfTextLine[],
  contentRegions: LayoutRegion[]
): AnchorCandidate[] {
  const sortedLefts = usable.map((l) => l.normLeft).sort((a, b) => a - b);
  const primaryLeft = sortedLefts[Math.floor(sortedLefts.length * 0.15)] ?? 0.05;

  const anchorByLine = new Map<number, AnchorCandidate>();

  // Pass 1: Primary explicit question headers ("Câu 1", "Cdu 2", "Cầu 3", "Ví dụ 4", ...)
  for (let i = 0; i < usable.length; i++) {
    const line = usable[i];
    const cleanText = stripLeadingNoise(line.text);
    if (!cleanText || SECTION_BANNER_RE.test(cleanText)) continue;
    const explicitMatch = HEADER_QUESTION_RE.exec(cleanText);
    if (explicitMatch) {
      const qNum = parseInt(normalizeQuestionNumberToken(explicitMatch[1]), 10);
      if (!Number.isNaN(qNum) && qNum >= 1) {
        anchorByLine.set(i, {
          lineIdx: i,
          qNum,
          normTop: line.normTop,
          explicit: true,
        });
        continue;
      }
    }
    const colonMatch = HEADER_QUESTION_COLON_RE.exec(cleanText);
    if (colonMatch) {
      const parsed = parseInt(normalizeQuestionNumberToken(colonMatch[1]), 10);
      anchorByLine.set(i, {
        lineIdx: i,
        qNum: !Number.isNaN(parsed) && parsed >= 1 ? parsed : null,
        normTop: line.normTop,
        explicit: true,
      });
    }
  }

  // Pass 1b: Exercise headers ("Bài 1", "Bài tập 2") ONLY if no primary "Câu/VD" exists on page
  // and not in document header/footer strips or ALL-CAPS lesson banners
  if (anchorByLine.size === 0) {
    for (let i = 0; i < usable.length; i++) {
      const line = usable[i];
      const cleanText = stripLeadingNoise(line.text);
      if (!cleanText) continue;
      if (line.normTop > 0.9 || line.normBottom < 0.08) continue;
      if (SECTION_BANNER_RE.test(cleanText)) continue;
      if (FOOTER_NOISE_RE.test(cleanText)) continue;
      const exMatch = HEADER_EXERCISE_RE.exec(cleanText);
      if (exMatch) {
        const qNum = parseInt(normalizeQuestionNumberToken(exMatch[1]), 10);
        if (!Number.isNaN(qNum) && qNum >= 1) {
          anchorByLine.set(i, {
            lineIdx: i,
            qNum,
            normTop: line.normTop,
            explicit: true,
          });
        }
      }
    }
  }

  // Pass 2: If no explicit "Câu/Bài/VD" headers exist on this page, look for clean left-margin "1. ", "2. "
  if (anchorByLine.size === 0) {
    for (let i = 0; i < usable.length; i++) {
      const line = usable[i];
      const cleanText = stripLeadingNoise(line.text);
      if (!cleanText) continue;
      if (CHOICE_LINE_RE.test(cleanText)) continue;
      if (SECTION_BANNER_RE.test(cleanText)) continue;

      const numMatch = HEADER_NUMBERED_RE.exec(cleanText);
      if (numMatch && Math.abs(line.normLeft - primaryLeft) <= 0.065) {
        const qNum = parseInt(numMatch[1], 10);
        if (!Number.isNaN(qNum) && qNum >= 1 && qNum <= 60) {
          anchorByLine.set(i, {
            lineIdx: i,
            qNum,
            normTop: line.normTop,
            explicit: true,
          });
        }
      }
    }
  }

  // Pass 3: Missed-Header Recovery via D. answer-end + PP-DocLayout-L block transitions
  // Prevents merging 2 questions into 1 when OCR drops or corrupts a "Câu X" header,
  // while NEVER splitting D. away from A./B./C.
  let sawChoiceEnd = false;
  let lastChoiceRegion: LayoutRegion | null = null;
  let lastChoiceBottom = 0;
  let lastChoiceLeft = -1;
  let lastChoiceWasInline = false;

  for (let i = 0; i < usable.length; i++) {
    if (anchorByLine.has(i)) {
      sawChoiceEnd = false;
      lastChoiceRegion = null;
      lastChoiceLeft = -1;
      lastChoiceWasInline = false;
      continue;
    }

    const line = usable[i];
    const cleanText = line.text.trim();
    const isChoiceLine =
      CHOICE_LINE_RE.test(cleanText) || MULTI_CHOICE_INLINE_RE.test(cleanText);
    if (isChoiceLine) {
      lastChoiceLeft = line.normLeft;
    }
    const isInlineEnd = MULTI_CHOICE_INLINE_RE.test(cleanText) && /\b[DĐ]\s*[.)]/.test(cleanText);
    const hasChoiceEnd = LAST_CHOICE_RE.test(cleanText) || isInlineEnd;

    if (hasChoiceEnd) {
      sawChoiceEnd = true;
      lastChoiceRegion = findRegionForLine(line, contentRegions);
      lastChoiceBottom = line.normBottom;
      lastChoiceLeft = line.normLeft;
      lastChoiceWasInline = isInlineEnd;
      continue;
    }

    if (sawChoiceEnd && !isChoiceLine) {
      if (
        line.normTop > 0.91 ||
        isSectionBannerLine(cleanText) ||
        isAllCapsHeadingLine(cleanText) ||
        FOOTER_NOISE_RE.test(cleanText)
      ) {
        continue;
      }
      // Never start a new question on a lowercase continuation line or an OCR-corrupted choice line (e.g. "p. ...", "ID. ...")
      if (/^[a-zà-ỹ]/.test(cleanText)) {
        continue;
      }
      if (
        lastChoiceLeft >= 0 &&
        Math.abs(line.normLeft - lastChoiceLeft) <= 0.045 &&
        /^(?:[A-DĐ]|I[DĐ]|1[DĐ]|[0O]|b|p)\s*[.),:\s]/i.test(cleanText)
      ) {
        continue;
      }

      const nearLeftMargin = line.normLeft <= primaryLeft + 0.085;
      const curRegion = findRegionForLine(line, contentRegions);
      const enteredNewAiBlock =
        curRegion !== null && lastChoiceRegion !== null && curRegion !== lastChoiceRegion;
      const verticalGap = line.normTop - Math.max(usable[i - 1].normBottom, lastChoiceBottom);
      const substantialText = cleanText.length >= 16 && cleanText.split(/\s+/).length >= 3;
      const outdentedLeft = lastChoiceLeft >= 0 && line.normLeft < lastChoiceLeft - 0.012;

      if (
        nearLeftMargin &&
        substantialText &&
        (enteredNewAiBlock || lastChoiceWasInline || outdentedLeft || verticalGap >= 0.0015)
      ) {
        anchorByLine.set(i, {
          lineIdx: i,
          qNum: null,
          normTop: line.normTop,
          explicit: false,
        });
        sawChoiceEnd = false;
        lastChoiceRegion = null;
        lastChoiceLeft = -1;
        lastChoiceWasInline = false;
      }
    }
  }

  // Pass 3c: Post-Subpart (a/b/c/d essay) Outdent Recovery
  // Recovers tightly spaced essay questions sitting right below an indented "b) ..." or "c) ..." line
  let sawSubpartB = false;
  let subpartLeft = -1;
  for (let i = 0; i < usable.length; i++) {
    if (anchorByLine.has(i)) {
      sawSubpartB = false;
      subpartLeft = -1;
      continue;
    }
    const rawT = usable[i].text.trim();
    if (/^[b-d][.)]\s+\S/.test(rawT) && usable[i].normLeft > primaryLeft + 0.006) {
      sawSubpartB = true;
      subpartLeft = usable[i].normLeft;
      continue;
    }
    if (sawSubpartB) {
      if (/^[a-h][.)]\s+/i.test(rawT)) {
        subpartLeft = Math.max(subpartLeft, usable[i].normLeft);
        continue;
      }
      const cleanT = stripLeadingNoise(rawT);
      if (
        usable[i].normTop <= 0.91 &&
        usable[i].normLeft <= primaryLeft + 0.025 &&
        usable[i].normLeft < subpartLeft - 0.006 &&
        cleanT.length >= 4 &&
        /^[A-ZÀ-Ỹ]/.test(cleanT) &&
        !isSectionBannerLine(rawT) &&
        !isAllCapsHeadingLine(cleanT) &&
        !FOOTER_NOISE_RE.test(cleanT)
      ) {
        anchorByLine.set(i, {
          lineIdx: i,
          qNum: null,
          normTop: usable[i].normTop,
          explicit: false,
        });
        sawSubpartB = false;
        subpartLeft = -1;
      }
    }
  }

  // Pass 3b: Leading Question Recovery (handles top-of-page questions with or without A/B/C/D choices)
  if (anchorByLine.size > 0) {
    const firstAnchorIdx = Math.min(...anchorByLine.keys());
    const firstAnchorQ = anchorByLine.get(firstAnchorIdx)?.qNum ?? null;
    if (firstAnchorIdx >= 1) {
      // Only consider lines AFTER any top section banner (avoid hijacking preceding-question spillover above BÀI TẬP VỀ NHÀ)
      let searchStart = 0;
      for (let k = 0; k < firstAnchorIdx; k++) {
        if (isSectionBannerLine(usable[k].text)) {
          searchStart = k + 1;
        }
      }
      let firstStemIdx = -1;
      for (let k = searchStart; k < firstAnchorIdx; k++) {
        const rawT = usable[k].text.trim();
        const cleanT = stripLeadingNoise(rawT);
        const looksLikeMisreadHeader =
          /(?:^|\b)(?:c[aâ]u|b[aà]i)\s*\d+/i.test(rawT) ||
          /^(?:\S{1,6}\s+)?[^\s:]{1,3}\s*:/.test(cleanT);
        if (
          cleanT.length >= 20 &&
          cleanT.split(/\s+/).length >= 4 &&
          (!/^[a-zà-ỹ]/.test(cleanT) || looksLikeMisreadHeader) &&
          !isSectionBannerLine(rawT) &&
          !FOOTER_NOISE_RE.test(cleanT) &&
          !CHOICE_LINE_RE.test(rawT) &&
          !MULTI_CHOICE_INLINE_RE.test(rawT)
        ) {
          firstStemIdx = k;
          break;
        }
      }
      if (firstStemIdx !== -1) {
        let hasChoiceAfterStem = false;
        for (let k = firstStemIdx + 1; k < firstAnchorIdx; k++) {
          const rawT = usable[k].text.trim();
          if (CHOICE_LINE_RE.test(rawT) || MULTI_CHOICE_INLINE_RE.test(rawT)) {
            hasChoiceAfterStem = true;
            break;
          }
        }
        const stemClean = stripLeadingNoise(usable[firstStemIdx].text);
        const stemTop = usable[firstStemIdx].normTop;
        const firstAncTop = usable[firstAnchorIdx].normTop;
        const hasEssayDiagramAboveAnchor = contentRegions.some(
          (r) =>
            VISUAL_ATTACHMENT_LABELS.has(r.label) &&
            r.y + r.h * 0.5 >= stemTop &&
            r.y + r.h * 0.5 <= firstAncTop
        );
        const qualifiesEssay =
          stemClean.length >= 20 &&
          /^[A-ZÀ-Ỹ]/.test(stemClean) &&
          usable[firstStemIdx].normLeft <= primaryLeft + 0.045 &&
          (hasEssayDiagramAboveAnchor || firstAncTop - stemTop >= 0.09);

        if (hasChoiceAfterStem || (qualifiesEssay && firstAnchorQ !== 1)) {
          anchorByLine.set(firstStemIdx, {
            lineIdx: firstStemIdx,
            qNum: null,
            normTop: usable[firstStemIdx].normTop,
            explicit: false,
          });
        }
      }
    }
  }

  // Pass 4: If essay/short-answer page still has an isolated PP-DocLayout-L paragraph_title below
  // the first question header, split ONLY if it isn't a section/document banner
  const anchors = Array.from(anchorByLine.values()).sort((a, b) => a.lineIdx - b.lineIdx);
  const firstAnchorLineIdx = anchors.length > 0 ? anchors[0].lineIdx : 0;
  if (anchors.length > 0 && contentRegions.length > 0) {
    for (const region of contentRegions) {
      if (region.label !== "paragraph_title") continue;
      if (region.x > primaryLeft + 0.08 || region.h < 0.015) continue;
      if (region.y > 0.91) continue;
      const hasAnchorInside = anchors.some(
        (a) => a.normTop >= region.y - 0.015 && a.normTop <= region.y + region.h + 0.015
      );
      if (hasAnchorInside) continue;
      const firstLineIdx = usable.findIndex(
        (l) =>
          l.normTop >= region.y - 0.006 &&
          l.normBottom <= region.y + region.h + 0.01 &&
          !CHOICE_LINE_RE.test(l.text.trim())
      );
      if (firstLineIdx > firstAnchorLineIdx && !anchorByLine.has(firstLineIdx)) {
        const lineText = usable[firstLineIdx].text.trim();
        const isAllCaps =
          lineText.length >= 6 &&
          lineText === lineText.toUpperCase() &&
          /[A-ZÀ-Ỹ]{4,}/.test(lineText);
        if (
          !isAllCaps &&
          !SECTION_BANNER_RE.test(lineText) &&
          !FOOTER_NOISE_RE.test(lineText)
        ) {
          anchorByLine.set(firstLineIdx, {
            lineIdx: firstLineIdx,
            qNum: null,
            normTop: usable[firstLineIdx].normTop,
            explicit: false,
          });
        }
      }
    }
  }

  return Array.from(anchorByLine.values()).sort((a, b) => a.lineIdx - b.lineIdx);
}

function assignQuestionLabels(anchors: AnchorCandidate[]): string[] {
  // Consensus monotonic numbering: fixes single OCR hollow-digit glitches (e.g. "Câu 18, 19, 14, 16, 17, 18")
  const baseVotes = new Map<number, number>();
  let explicitCount = 0;
  for (let i = 0; i < anchors.length; i++) {
    const q = anchors[i].qNum;
    if (q !== null) {
      explicitCount++;
      const candidateBase = q - i;
      if (candidateBase >= 1) {
        baseVotes.set(candidateBase, (baseVotes.get(candidateBase) ?? 0) + 1);
      }
    }
  }

  let bestBase = -1;
  let bestVotes = 0;
  for (const [base, votes] of baseVotes.entries()) {
    if (votes > bestVotes || (votes === bestVotes && (bestBase === -1 || base < bestBase))) {
      bestBase = base;
      bestVotes = votes;
    }
  }

  if (
    bestBase >= 1 &&
    (bestVotes >= 2 || (anchors.length >= 2 && bestVotes >= 1 && bestVotes >= explicitCount / 2))
  ) {
    return anchors.map((_, i) => `Câu ${bestBase + i}`);
  }

  const labels: string[] = new Array(anchors.length);
  for (let i = 0; i < anchors.length; i++) {
    const q = anchors[i].qNum;
    if (q !== null) {
      labels[i] = `Câu ${q}`;
      continue;
    }

    // Check if an explicit question follows so we can interpolate exact number (e.g. Câu 1 -> [Câu 2] -> Câu 3)
    let prevExplicitIdx = -1;
    for (let j = i - 1; j >= 0; j--) {
      if (anchors[j].qNum !== null) {
        prevExplicitIdx = j;
        break;
      }
    }
    let nextExplicitIdx = -1;
    for (let j = i + 1; j < anchors.length; j++) {
      if (anchors[j].qNum !== null) {
        nextExplicitIdx = j;
        break;
      }
    }

    if (prevExplicitIdx !== -1 && nextExplicitIdx !== -1) {
      const prevNum = anchors[prevExplicitIdx].qNum!;
      const nextNum = anchors[nextExplicitIdx].qNum!;
      if (nextNum - prevNum === nextExplicitIdx - prevExplicitIdx) {
        labels[i] = `Câu ${prevNum + (i - prevExplicitIdx)}`;
        continue;
      }
    }

    if (prevExplicitIdx !== -1) {
      labels[i] = `Câu ${anchors[prevExplicitIdx].qNum! + (i - prevExplicitIdx)}`;
    } else if (nextExplicitIdx !== -1 && anchors[nextExplicitIdx].qNum! > nextExplicitIdx - i) {
      labels[i] = `Câu ${anchors[nextExplicitIdx].qNum! - (nextExplicitIdx - i)}`;
    } else {
      labels[i] = `Câu ${i + 1}`;
    }
  }
  return labels;
}

function buildBoxesFromLines(
  lines: PdfTextLine[],
  analysis: InkAnalysis | null,
  layoutRegions: LayoutRegion[],
  source: DetectedQuestionBox["source"]
): DetectedQuestionBox[] {
  const noiseRegions = layoutRegions.filter((r) => NOISE_LAYOUT_LABELS.has(r.label));
  const contentRegions = layoutRegions.filter((r) => !NOISE_LAYOUT_LABELS.has(r.label));
  const visualAttachments = contentRegions.filter((r) => VISUAL_ATTACHMENT_LABELS.has(r.label));

  // Detect header/footer Y-bands: if any line in the top/bottom edge matches FOOTER_NOISE_RE
  // or HEADER_EXERCISE_RE (e.g. "Page 3 of 5" on right + "Bài 3:..." on left), drop the entire row
  const edgeNoiseBands: Array<{ top: number; bottom: number; isFooter: boolean }> = [];
  for (const l of lines) {
    const trimmed = l.text.trim();
    if (!trimmed) continue;
    const isTopEdge = l.normBottom < 0.08;
    const isBottomEdge = l.normTop > 0.90;
    if (!isTopEdge && !isBottomEdge) continue;
    if (
      FOOTER_NOISE_RE.test(trimmed) ||
      HEADER_EXERCISE_RE.test(trimmed) ||
      SECTION_BANNER_RE.test(trimmed)
    ) {
      edgeNoiseBands.push({
        top: l.normTop - 0.012,
        bottom: l.normBottom + 0.012,
        isFooter: isBottomEdge,
      });
    }
  }
  const inEdgeNoiseBand = (l: PdfTextLine) => {
    const cy = (l.normTop + l.normBottom) * 0.5;
    return edgeNoiseBands.some((b) => cy >= b.top && cy <= b.bottom);
  };

  const edgeFooterTops = lines
    .filter((l) => l.normTop > 0.90 && inEdgeNoiseBand(l))
    .map((l) => l.normTop - 0.004);
  const edgeHeaderBottoms = lines
    .filter((l) => l.normBottom < 0.08 && inEdgeNoiseBand(l))
    .map((l) => l.normBottom + 0.004);

  const usable = lines.filter((l) => {
    const trimmed = l.text.trim();
    if (!trimmed) return false;
    if (analysis) {
      const cx = (l.normLeft + l.normRight) * 0.5;
      if (cx < analysis.contentMinXNorm || cx > analysis.contentMaxXNorm) {
        return false;
      }
    }
    const cleanLine = stripLeadingNoise(trimmed);
    const looksLikeQuestionOrChoice =
      HEADER_QUESTION_RE.test(cleanLine) ||
      HEADER_QUESTION_COLON_RE.test(cleanLine) ||
      CHOICE_LINE_RE.test(cleanLine) ||
      MULTI_CHOICE_INLINE_RE.test(cleanLine);
    const inExtremeEdge = l.normBottom < 0.08 || l.normTop > 0.90;
    if (!looksLikeQuestionOrChoice && inExtremeEdge && inEdgeNoiseBand(l)) return false;
    if (!looksLikeQuestionOrChoice && noiseRegions.length > 0 && isInsideNoiseRegion(l, noiseRegions)) {
      return false;
    }
    return true;
  });
  if (usable.length === 0) return [];

  const anchors = collectQuestionAnchors(usable, contentRegions);
  if (anchors.length === 0) return [];
  const labels = assignQuestionLabels(anchors);

  const maxLineBottom = Math.max(...usable.map((l) => l.normBottom));
  const sortedPageLefts = usable.map((l) => l.normLeft).sort((a, b) => a - b);
  const pagePrimaryLeft = sortedPageLefts[Math.floor(sortedPageLefts.length * 0.15)] ?? 0.05;
  const firstMinNormY = Math.max(
    0,
    analysis && analysis.topBannerBottomNorm < anchors[0].normTop
      ? analysis.topBannerBottomNorm
      : 0,
    ...edgeHeaderBottoms.filter((y) => y < anchors[0].normTop),
    ...lines
      .filter((l) => l.normBottom < anchors[0].normTop && isSectionBannerLine(l.text))
      .map((l) => l.normBottom + 0.002),
    ...noiseRegions
      .filter((r) => r.y + r.h < anchors[0].normTop)
      .map((r) => r.y + r.h + 0.002)
  );
  const lastAnchorTop = anchors[anchors.length - 1].normTop;
  const lastFooterTop = Math.min(
    1,
    ...edgeFooterTops.filter((y) => y > lastAnchorTop + 0.015),
    ...noiseRegions
      .filter((r) => r.y > lastAnchorTop + 0.02)
      .map((r) => r.y - 0.002)
  );
  const lastVisualBottom = Math.max(
    maxLineBottom,
    ...visualAttachments
      .filter((v) => v.y >= lastAnchorTop - 0.005 && v.y + v.h < lastFooterTop - 0.004)
      .map((v) => v.y + v.h)
  );
  const lastContentBottom = Math.min(
    lastFooterTop,
    Math.min(0.985, lastVisualBottom + 0.014)
  );

  // Compute non-overlapping minimum-ink valley split points between every adjacent question pair
  const splitBoundaries: number[] = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const curStart = anchors[i].lineIdx;
    const nextStart = anchors[i + 1].lineIdx;
    const curHeaderTop = anchors[i].normTop;
    const nextHeaderTop = anchors[i + 1].normTop;

    let prevContentBottom = usable[curStart].normBottom;
    let lastPrevMid = (usable[curStart].normTop + usable[curStart].normBottom) * 0.5;
    let bannerTopBeforeNext: number | null = null;
    for (let li = curStart; li < nextStart; li++) {
      if (li > curStart && isSectionBannerLine(usable[li].text)) {
        bannerTopBeforeNext = Math.min(bannerTopBeforeNext ?? 1, usable[li].normTop);
        break;
      }
      if (usable[li].normBottom > prevContentBottom) {
        prevContentBottom = usable[li].normBottom;
        lastPrevMid = (usable[li].normTop + usable[li].normBottom) * 0.5;
      }
    }

    const effectiveNextTop = bannerTopBeforeNext ?? nextHeaderTop;

    // Include any AI-detected diagram/formula/table strictly belonging to question i below its text
    for (const vis of visualAttachments) {
      const visBottom = vis.y + vis.h;
      if (
        vis.y >= curHeaderTop - 0.005 &&
        visBottom <= effectiveNextTop - 0.002 &&
        visBottom > prevContentBottom
      ) {
        prevContentBottom = visBottom;
        lastPrevMid = Math.max(lastPrevMid, visBottom - 0.006);
      }
    }

    const nextMid =
      bannerTopBeforeNext !== null
        ? bannerTopBeforeNext - 0.002
        : (usable[nextStart].normTop + usable[nextStart].normBottom) * 0.5;
    const safeLowerBound = Math.max(curHeaderTop + 0.012, nextMid - 0.003);
    const searchUpper = Math.min(
      safeLowerBound - 0.001,
      Math.max(lastPrevMid + 0.002, prevContentBottom - 0.008)
    );
    const searchLower = Math.max(
      searchUpper + 0.001,
      Math.min(safeLowerBound, effectiveNextTop - 0.001)
    );
    const valleyY = findValleySplitY(analysis, searchUpper, searchLower);
    splitBoundaries.push(valleyY);
  }

  const boxes: DetectedQuestionBox[] = [];
  const boundLeft = analysis?.contentMinXNorm ?? 0.015;
  const boundRight = analysis?.contentMaxXNorm ?? 0.985;
  for (let i = 0; i < anchors.length; i++) {
    const minNormY = i === 0 ? firstMinNormY : splitBoundaries[i - 1];
    const maxNormY = i === anchors.length - 1 ? lastContentBottom : splitBoundaries[i];

    const rawTop = Math.max(minNormY, anchors[i].normTop - 0.006);
    const rawBottom = Math.min(maxNormY, maxNormY);

    const startLineIdx = anchors[i].lineIdx;
    const endLineIdx = i < anchors.length - 1 ? anchors[i + 1].lineIdx : usable.length;
    let rawX0 = boundRight;
    let rawX1 = boundLeft;
    for (let li = startLineIdx; li < endLineIdx; li++) {
      const qLine = usable[li];
      if (qLine.normBottom < minNormY || qLine.normTop > maxNormY) continue;
      if (qLine.normLeft < pagePrimaryLeft - 0.08 && qLine.text.trim().length <= 4) continue;
      rawX0 = Math.min(rawX0, qLine.normLeft - 0.025);
      rawX1 = Math.max(rawX1, qLine.normRight + 0.025);
    }
    if (rawX1 <= rawX0) {
      rawX0 = boundLeft;
      rawX1 = boundRight;
    }

    // Expand horizontal span if an AI attachment overlaps vertically inside [minNormY, maxNormY]
    for (const vis of visualAttachments) {
      const cy = vis.y + vis.h * 0.5;
      if (cy >= minNormY && cy <= maxNormY) {
        rawX0 = Math.min(rawX0, vis.x - 0.015);
        rawX1 = Math.max(rawX1, vis.x + vis.w + 0.015);
      }
    }

    rawX0 = Math.max(boundLeft, rawX0);
    rawX1 = Math.min(boundRight, rawX1);

    const rawBox: NormBox = {
      x: rawX0,
      y: rawTop,
      w: Math.max(0.1, rawX1 - rawX0),
      h: Math.max(0.022, rawBottom - rawTop),
    };

    const trimmed = analysis
      ? trimBoxToInk(analysis, rawBox, { minNormY, maxNormY })
      : rawBox;
    if (trimmed.h < 0.018 || trimmed.w < 0.08) continue;

    if (!anchors[i].explicit) {
      const hasVisualInside = visualAttachments.some((vis) => {
        const cy = vis.y + vis.h * 0.5;
        return cy >= minNormY && cy <= maxNormY;
      });
      if (!hasVisualInside) {
        const boxLines = usable
          .slice(startLineIdx, endLineIdx)
          .filter((l) => l.normBottom >= minNormY && l.normTop <= maxNormY);
        const combinedText = boxLines.map((l) => l.text.trim()).join(" ").trim();
        const onlyHeadings =
          boxLines.length > 0 &&
          boxLines.every((l) => isAllCapsHeadingLine(l.text) || isSectionBannerLine(l.text));
        if (combinedText.length < 15 || onlyHeadings) continue;
      }
    }

    boxes.push({
      id: `q-${source}-${i + 1}-${Math.round(trimmed.y * 1000)}`,
      label: labels[i],
      x: trimmed.x,
      y: trimmed.y,
      w: trimmed.w,
      h: trimmed.h,
      selected: true,
      source,
    });
  }

  return boxes;
}

function buildBoxesFromLayoutRegionsOnly(
  layoutRegions: LayoutRegion[],
  analysis: InkAnalysis | null
): DetectedQuestionBox[] {
  const contentRegions = layoutRegions
    .filter((r) => !NOISE_LAYOUT_LABELS.has(r.label))
    .sort((a, b) => a.y - b.y);
  if (contentRegions.length === 0) return [];

  // Group horizontally aligned or closely stacked layout blocks separated by clear gaps
  const groups: LayoutRegion[][] = [[contentRegions[0]]];
  for (let i = 1; i < contentRegions.length; i++) {
    const r = contentRegions[i];
    const curGroup = groups[groups.length - 1];
    const groupBottom = Math.max(...curGroup.map((g) => g.y + g.h));
    const isAttachment = VISUAL_ATTACHMENT_LABELS.has(r.label);
    const gap = r.y - groupBottom;
    if (gap <= 0.012 || (isAttachment && gap <= 0.028)) {
      curGroup.push(r);
    } else {
      groups.push([r]);
    }
  }

  const splitBoundaries: number[] = [];
  for (let i = 0; i < groups.length - 1; i++) {
    const b1 = Math.max(...groups[i].map((g) => g.y + g.h));
    const t2 = Math.min(...groups[i + 1].map((g) => g.y));
    splitBoundaries.push(findValleySplitY(analysis, b1 - 0.002, t2 + 0.002));
  }

  const results: DetectedQuestionBox[] = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const minNormY = i === 0 ? 0 : splitBoundaries[i - 1];
    const maxNormY = i === groups.length - 1 ? 1 : splitBoundaries[i];

    const rawBox: NormBox = {
      x: Math.max(0.01, Math.min(...g.map((r) => r.x)) - 0.01),
      y: Math.max(minNormY, Math.min(...g.map((r) => r.y)) - 0.006),
      w: 0,
      h: 0,
    };
    const rawX1 = Math.min(0.99, Math.max(...g.map((r) => r.x + r.w)) + 0.01);
    const rawY1 = Math.min(maxNormY, Math.max(...g.map((r) => r.y + r.h)) + 0.006);
    rawBox.w = Math.max(0.1, rawX1 - rawBox.x);
    rawBox.h = Math.max(0.022, rawY1 - rawBox.y);

    const trimmed = analysis
      ? trimBoxToInk(analysis, rawBox, { minNormY, maxNormY })
      : rawBox;
    if (trimmed.h < 0.02 || trimmed.w < 0.08) continue;

    results.push({
      id: `q-ai-${i + 1}-${Math.round(trimmed.y * 1000)}`,
      label: `Câu ${results.length + 1}`,
      x: trimmed.x,
      y: trimmed.y,
      w: trimmed.w,
      h: trimmed.h,
      selected: true,
      source: "ai",
    });
  }

  return results;
}

function detectVisuallyFromInk(analysis: InkAnalysis): DetectedQuestionBox[] {
  const { height: h, rowInk } = analysis;

  interface Band {
    y0: number;
    y1: number;
  }
  const rawBands: Band[] = [];
  let inBand = false;
  let bandStart = 0;
  let blankStreak = 0;
  const maxIntraLineBlank = Math.max(1, Math.round(h * 0.004));

  for (let y = 0; y < h; y++) {
    const hasInk = rowInk[y] > 0.006;
    if (hasInk) {
      if (!inBand) {
        inBand = true;
        bandStart = y;
      }
      blankStreak = 0;
    } else if (inBand) {
      blankStreak++;
      if (blankStreak > maxIntraLineBlank) {
        rawBands.push({ y0: bandStart, y1: y - blankStreak });
        inBand = false;
      }
    }
  }
  if (inBand) {
    rawBands.push({ y0: bandStart, y1: h - 1 });
  }

  if (rawBands.length === 0) return [];

  const bands = [...rawBands];
  while (bands.length >= 2) {
    const first = bands[0];
    const second = bands[1];
    const firstH = (first.y1 - first.y0) / h;
    const gap = (second.y0 - first.y1) / h;
    if (first.y1 / h < 0.05 && firstH < 0.025 && gap > 0.02) {
      bands.shift();
    } else {
      break;
    }
  }
  while (bands.length >= 2) {
    const last = bands[bands.length - 1];
    const prev = bands[bands.length - 2];
    const lastH = (last.y1 - last.y0) / h;
    const gap = (last.y0 - prev.y1) / h;
    if (last.y0 / h > 0.92 && lastH < 0.035 && gap > 0.025) {
      bands.pop();
    } else {
      break;
    }
  }

  if (bands.length === 0) return [];
  if (bands.length === 1) {
    const single = trimBoxToInk(analysis, {
      x: 0.015,
      y: Math.max(0, bands[0].y0 / h - 0.01),
      w: 0.97,
      h: Math.min(1, (bands[0].y1 - bands[0].y0) / h + 0.02),
    });
    return single.h >= 0.022 && single.w >= 0.08
      ? [
          {
            id: "q-vis-1",
            label: "Câu 1",
            ...single,
            selected: true,
            source: "visual",
          },
        ]
      : [];
  }

  const gaps: number[] = [];
  for (let i = 1; i < bands.length; i++) {
    gaps.push(Math.max(0, (bands[i].y0 - bands[i - 1].y1) / h));
  }
  const sortedGaps = [...gaps].sort((a, b) => a - b);
  const medianGap = sortedGaps[Math.floor(sortedGaps.length * 0.45)] ?? 0.008;
  const maxGap = sortedGaps[sortedGaps.length - 1] ?? 0.02;

  const splitThreshold = Math.max(
    0.014,
    Math.min(0.052, Math.max(medianGap * 1.6, maxGap * 0.42))
  );

  const blocks: Band[] = [{ ...bands[0] }];
  for (let i = 1; i < bands.length; i++) {
    const gap = (bands[i].y0 - bands[i - 1].y1) / h;
    if (gap >= splitThreshold) {
      blocks.push({ ...bands[i] });
    } else {
      blocks[blocks.length - 1].y1 = bands[i].y1;
    }
  }

  const merged: Band[] = [];
  for (const blk of blocks) {
    const normH = (blk.y1 - blk.y0) / h;
    const prev = merged[merged.length - 1];
    if (prev && normH < 0.032 && (blk.y0 - prev.y1) / h < 0.06) {
      prev.y1 = blk.y1;
    } else {
      merged.push({ ...blk });
    }
  }

  const results: DetectedQuestionBox[] = [];
  for (let i = 0; i < merged.length; i++) {
    const prevMid =
      i === 0 ? 0 : (merged[i - 1].y1 + merged[i].y0) * 0.5 / h;
    const nextMid =
      i === merged.length - 1 ? 1 : (merged[i].y1 + merged[i + 1].y0) * 0.5 / h;
    const ny0 = Math.max(prevMid, merged[i].y0 / h - 0.008);
    const ny1 = Math.min(nextMid, merged[i].y1 / h + 0.008);
    const trimmed = trimBoxToInk(
      analysis,
      {
        x: 0.015,
        y: ny0,
        w: 0.97,
        h: Math.max(0.02, ny1 - ny0),
      },
      { minNormY: prevMid, maxNormY: nextMid }
    );
    if (trimmed.h < 0.022 || trimmed.w < 0.08) continue;

    results.push({
      id: `q-vis-${results.length + 1}-${Math.round(trimmed.y * 1000)}`,
      label: `Câu ${results.length + 1}`,
      x: trimmed.x,
      y: trimmed.y,
      w: trimmed.w,
      h: trimmed.h,
      selected: true,
      source: "visual",
    });
  }

  return results;
}

// Cached Tesseract OCR worker + active progress callback ref
let cachedOcrWorkerPromise: Promise<Tesseract.Worker> | null = null;
let activeProgressCb: ((status: string, progress: number) => void) | null = null;

function resolvePublicAssetUrl(subpath: string): string {
  if (typeof window === "undefined") return subpath;
  try {
    return new URL(subpath, window.location.href).href.replace(/\/$/, "");
  } catch {
    return subpath;
  }
}

async function getOcrWorker(): Promise<Tesseract.Worker> {
  if (cachedOcrWorkerPromise) {
    return cachedOcrWorkerPromise;
  }

  cachedOcrWorkerPromise = (async () => {
    const mod = await import("tesseract.js");
    const workerPath = resolvePublicAssetUrl("./tesseract/worker.min.js");
    const corePath = resolvePublicAssetUrl("./tesseract");
    const langPath = resolvePublicAssetUrl("./tesseract/lang");

    const worker = await mod.createWorker("vie", mod.OEM.LSTM_ONLY, {
      workerPath,
      corePath,
      langPath,
      workerBlobURL: false,
      gzip: true,
      logger: (m) => {
        activeProgressCb?.(m.status, typeof m.progress === "number" ? m.progress : 0);
      },
    });
    await worker.setParameters({
      tessedit_pageseg_mode: mod.PSM.AUTO,
    });
    return worker;
  })().catch((err) => {
    cachedOcrWorkerPromise = null;
    throw err;
  });

  return cachedOcrWorkerPromise;
}

export function warmupQuestionDetector(): void {
  if (typeof window === "undefined") return;
  warmupDocLayoutSession();
  void getOcrWorker().catch(() => {});
}

async function extractOcrLines(
  imgEl: HTMLImageElement,
  onProgress?: (status: string, progress: number) => void,
  aggressive = false
): Promise<PdfTextLine[]> {
  const ocrCanvas = buildOcrCanvas(imgEl, aggressive);
  if (!ocrCanvas) return [];

  activeProgressCb = onProgress ?? null;
  try {
    const worker = await getOcrWorker();
    const res = await worker.recognize(ocrCanvas, {}, { blocks: true });
    const cw = Math.max(1, ocrCanvas.width);
    const ch = Math.max(1, ocrCanvas.height);

    const ocrLines: PdfTextLine[] = [];
    for (const block of res.data.blocks ?? []) {
      for (const para of block.paragraphs ?? []) {
        for (const line of para.lines ?? []) {
          const text = line.text.replace(/\s+/g, " ").trim();
          if (!text) continue;
          ocrLines.push({
            text,
            normLeft: Math.max(0, Math.min(1, line.bbox.x0 / cw)),
            normTop: Math.max(0, Math.min(1, line.bbox.y0 / ch)),
            normRight: Math.max(0, Math.min(1, line.bbox.x1 / cw)),
            normBottom: Math.max(0, Math.min(1, line.bbox.y1 / ch)),
          });
        }
      }
    }

    ocrLines.sort((a, b) => a.normTop - b.normTop || a.normLeft - b.normLeft);
    return ocrLines;
  } finally {
    activeProgressCb = null;
  }
}

export interface DetectQuestionsOptions {
  textLines?: PdfTextLine[];
  onProgress?: (status: string, progress: number) => void;
}

/**
 * Synchronous helper for digital text PDFs or fast visual fallback (includes valley cut protection).
 */
export function detectQuestionsOnPage(
  imgEl: HTMLImageElement,
  textLines?: PdfTextLine[]
): DetectedQuestionBox[] {
  const analysis = analyzeImageInk(imgEl);
  if (textLines && textLines.length >= 3) {
    const byText = buildBoxesFromLines(textLines, analysis, [], "text");
    if (byText.length > 0) return byText;
  }
  if (!analysis) return [];
  return detectVisuallyFromInk(analysis);
}

interface CachedPageDetectEntry {
  src: string;
  w: number;
  h: number;
  digitalKey: number;
  boxes: DetectedQuestionBox[];
}

interface CachedPageContEntry {
  src: string;
  w: number;
  h: number;
  digitalKey: number;
  result: PageDetectionWithContinuation;
}

const pageDetectCache = new WeakMap<HTMLImageElement, CachedPageDetectEntry>();
const pageContCache = new WeakMap<HTMLImageElement, CachedPageContEntry>();

function cloneDetectedBoxes(boxes: DetectedQuestionBox[]): DetectedQuestionBox[] {
  return boxes.map((b) => ({ ...b }));
}

function cloneContResult(res: PageDetectionWithContinuation): PageDetectionWithContinuation {
  return {
    questions: cloneDetectedBoxes(res.questions),
    leadingContinuation: res.leadingContinuation ? { ...res.leadingContinuation } : null,
  };
}

function needsBlurryRescue(
  boxes: DetectedQuestionBox[] | null,
  lines?: PdfTextLine[]
): boolean {
  if (!boxes || boxes.length === 0) return true;
  if (boxes.some((b) => b.h > 0.48)) return true;

  // If the first detected box starts far down the page (>22%) while non-banner text sits above it, Pass 1 missed the top question
  if (boxes[0].y > 0.22 && lines && lines.length > 0) {
    const hasTopContent = lines.some((l) => {
      const t = stripLeadingNoise(l.text);
      return (
        t.length >= 6 &&
        l.normBottom < boxes[0].y - 0.04 &&
        !FOOTER_NOISE_RE.test(t) &&
        !SECTION_BANNER_RE.test(t)
      );
    });
    if (hasTopContent) return true;
  }

  const nums: number[] = [];
  for (const b of boxes) {
    const m = b.label.match(/(\d+)/);
    if (m) nums.push(parseInt(m[1], 10));
  }
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] - nums[i - 1] >= 2) return true;
  }
  return false;
}

/**
 * Full Hybrid Offline AI Exam Question Detector:
 * 1. Runs offline ONNX Document Layout AI (PP-DocLayout-L INT8) + Vietnamese OCR in parallel.
 * 2. On blurry/low-contrast scans where Pass 1 misses text, triggers an aggressive upscaled
 *    illumination-normalized + sharpened Pass 2 OCR rescue automatically.
 * 3. Pixel-level Minimum-Ink Valley Cutter snaps every horizontal cut strictly inside blank
 *    paper gaps so adjacent A./B./C./D. answer lines never overlap.
 */
export async function detectQuestionsOnPageAsync(
  imgEl: HTMLImageElement,
  options: DetectQuestionsOptions = {}
): Promise<DetectedQuestionBox[]> {
  const natW = imgEl.naturalWidth || imgEl.width;
  const natH = imgEl.naturalHeight || imgEl.height;
  const imgSrc = imgEl.src || "";
  const digitalKey = options.textLines?.length ?? 0;

  const cached = pageDetectCache.get(imgEl);
  if (
    cached &&
    cached.src === imgSrc &&
    cached.w === natW &&
    cached.h === natH &&
    cached.digitalKey === digitalKey
  ) {
    return cloneDetectedBoxes(cached.boxes);
  }

  const analysis = analyzeImageInk(imgEl);
  const hasDigitalText = Boolean(options.textLines && options.textLines.length >= 3);

  // Step 1: Run ONNX layout analysis and OCR extraction in parallel
  const [layoutRegions, initialLines] = await Promise.all([
    detectLayoutWithOnnx(imgEl, options.onProgress).catch(() => [] as LayoutRegion[]),
    hasDigitalText
      ? Promise.resolve(options.textLines!)
      : extractOcrLines(imgEl, options.onProgress, false).catch(() => [] as PdfTextLine[]),
  ]);

  const aiActive = layoutRegions.length > 0;
  let finalBoxes: DetectedQuestionBox[] | null = null;

  if (initialLines.length > 0) {
    const source: DetectedQuestionBox["source"] = aiActive
      ? "ai"
      : hasDigitalText
        ? "text"
        : "ocr";
    const byLines = buildBoxesFromLines(initialLines, analysis, layoutRegions, source);
    if (byLines.length > 0) {
      finalBoxes = byLines;
    }
  }

  // Step 2: Blurry/Hollow-Font Rescue Pass 2 (upscaled + stronger normalization, thickening & sharpening)
  if (!hasDigitalText && needsBlurryRescue(finalBoxes, initialLines)) {
    options.onProgress?.("enhancing-blurry-scan", 0.5);
    const rescueLines = await extractOcrLines(imgEl, options.onProgress, true).catch(
      () => [] as PdfTextLine[]
    );
    if (rescueLines.length > 0) {
      const source: DetectedQuestionBox["source"] = aiActive ? "ai" : "ocr";
      const byRescue = buildBoxesFromLines(rescueLines, analysis, layoutRegions, source);
      if (byRescue.length > 0 && (!finalBoxes || byRescue.length > finalBoxes.length)) {
        finalBoxes = byRescue;
      }
    }
  }

  // Step 3: Pure AI Layout grouping when OCR produced no recognizable question headers
  if (!finalBoxes && aiActive) {
    const byAiLayout = buildBoxesFromLayoutRegionsOnly(layoutRegions, analysis);
    if (byAiLayout.length > 0) {
      finalBoxes = byAiLayout;
    }
  }

  // Step 4: Adaptive Otsu visual layout projection fallback
  if (!finalBoxes) {
    finalBoxes = analysis ? detectVisuallyFromInk(analysis) : [];
  }

  pageDetectCache.set(imgEl, {
    src: imgSrc,
    w: natW,
    h: natH,
    digitalKey,
    boxes: finalBoxes,
  });
  return cloneDetectedBoxes(finalBoxes);
}

export interface PageDetectionWithContinuation {
  questions: DetectedQuestionBox[];
  leadingContinuation: DetectedQuestionBox | null;
}

function detectLeadingContinuation(
  lines: PdfTextLine[],
  analysis: InkAnalysis | null,
  layoutRegions: LayoutRegion[],
  firstQuestionTop: number | null,
  source: DetectedQuestionBox["source"]
): DetectedQuestionBox | null {
  const noiseRegions = layoutRegions.filter((r) => NOISE_LAYOUT_LABELS.has(r.label));
  const contentRegions = layoutRegions.filter((r) => !NOISE_LAYOUT_LABELS.has(r.label));
  const visualAttachments = contentRegions.filter((r) => VISUAL_ATTACHMENT_LABELS.has(r.label));

  const cutoffY = firstQuestionTop !== null ? firstQuestionTop - 0.005 : 0.90;
  const candidateLines: PdfTextLine[] = [];
  let minNoiseBottom = 0;

  for (const l of lines) {
    const trimmed = l.text.trim();
    if (!trimmed) continue;
    if (l.normTop >= cutoffY) break;

    const isNoise =
      ((l.normBottom < 0.085 || l.normTop > 0.90) &&
        (FOOTER_NOISE_RE.test(trimmed) || SECTION_BANNER_RE.test(trimmed))) ||
      (noiseRegions.length > 0 && isInsideNoiseRegion(l, noiseRegions)) ||
      SECTION_BANNER_RE.test(trimmed);

    if (isNoise) {
      if (l.normBottom < 0.16) {
        minNoiseBottom = Math.max(minNoiseBottom, l.normBottom + 0.002);
      }
      continue;
    }
    candidateLines.push(l);
  }

  for (const r of noiseRegions) {
    if (r.y + r.h < 0.16) {
      minNoiseBottom = Math.max(minNoiseBottom, r.y + r.h + 0.002);
    }
  }

  const candidateVisuals = visualAttachments.filter(
    (v) => v.y + v.h <= cutoffY + 0.002 && v.y >= minNoiseBottom - 0.01
  );

  // Also scan raw dark pixel rows between page header and first question so minimalist
  // vector physics diagrams (e.g. wire arrows, circular loops) without text are always included
  let inkMinContTop = Infinity;
  let inkMaxContBottom = -Infinity;
  let inkRowCount = 0;
  if (analysis && cutoffY > minNoiseBottom + 0.012) {
    const { height: h, rowInk } = analysis;
    const y0 = Math.max(0, Math.floor((minNoiseBottom + 0.002) * h));
    const y1 = Math.min(h - 1, Math.floor(cutoffY * h));
    for (let y = y0; y <= y1; y++) {
      if (rowInk[y] > 0.005) {
        inkRowCount++;
        const ny = y / h;
        if (ny < inkMinContTop) inkMinContTop = ny;
        if ((y + 1) / h > inkMaxContBottom) inkMaxContBottom = (y + 1) / h;
      }
    }
  }

  if (candidateLines.length === 0 && candidateVisuals.length === 0 && inkRowCount < 10) {
    return null;
  }

  const tops = [
    ...candidateLines.map((l) => l.normTop),
    ...candidateVisuals.map((v) => v.y),
    ...(inkRowCount >= 10 ? [inkMinContTop] : []),
  ];
  const bottoms = [
    ...candidateLines.map((l) => l.normBottom),
    ...candidateVisuals.map((v) => v.y + v.h),
    ...(inkRowCount >= 10 ? [inkMaxContBottom] : []),
  ];
  const minContTop = Math.min(...tops);
  const maxContBottom = Math.max(...bottoms);

  // If this page had no question headers at all, only treat top-of-page content as continuation
  if (firstQuestionTop === null && minContTop > 0.42) {
    return null;
  }

  const minNormY =
    minNoiseBottom > 0
      ? findValleySplitY(analysis, Math.max(0, minNoiseBottom - 0.004), minContTop + 0.002)
      : 0;
  const maxNormY =
    firstQuestionTop !== null
      ? findValleySplitY(analysis, maxContBottom - 0.004, firstQuestionTop + 0.002)
      : Math.min(0.985, maxContBottom + 0.015);

  let rawX0 = 0.015;
  let rawX1 = 0.985;
  for (const vis of candidateVisuals) {
    rawX0 = Math.min(rawX0, Math.max(0.01, vis.x - 0.01));
    rawX1 = Math.max(rawX1, Math.min(0.99, vis.x + vis.w + 0.01));
  }

  const rawBox: NormBox = {
    x: rawX0,
    y: Math.max(minNormY, minContTop - 0.01),
    w: Math.max(0.1, rawX1 - rawX0),
    h: Math.max(0.015, Math.min(maxNormY, maxContBottom + 0.01) - Math.max(minNormY, minContTop - 0.01)),
  };

  const trimmed = analysis ? trimBoxToInk(analysis, rawBox, { minNormY, maxNormY }) : rawBox;
  if (trimmed.h < 0.015 || trimmed.w < 0.08) return null;

  return {
    id: `q-cont-${Math.round(trimmed.y * 1000)}`,
    label: "Phần tiếp nối",
    x: trimmed.x,
    y: trimmed.y,
    w: trimmed.w,
    h: trimmed.h,
    selected: true,
    source,
  };
}

/**
 * Runs Hybrid AI + OCR question detection and ALSO extracts any orphan continuation
 * fragment sitting at the very top of the page above the first question header, so
 * multi-page exam scanners can stitch questions split across a page boundary.
 */
export async function detectQuestionsWithContinuationAsync(
  imgEl: HTMLImageElement,
  options: DetectQuestionsOptions = {}
): Promise<PageDetectionWithContinuation> {
  const natW = imgEl.naturalWidth || imgEl.width;
  const natH = imgEl.naturalHeight || imgEl.height;
  const imgSrc = imgEl.src || "";
  const digitalKey = options.textLines?.length ?? 0;

  const cached = pageContCache.get(imgEl);
  if (
    cached &&
    cached.src === imgSrc &&
    cached.w === natW &&
    cached.h === natH &&
    cached.digitalKey === digitalKey
  ) {
    return cloneContResult(cached.result);
  }

  const analysis = analyzeImageInk(imgEl);
  const hasDigitalText = Boolean(options.textLines && options.textLines.length >= 3);

  const [layoutRegions, initialLines] = await Promise.all([
    detectLayoutWithOnnx(imgEl, options.onProgress).catch(() => [] as LayoutRegion[]),
    hasDigitalText
      ? Promise.resolve(options.textLines!)
      : extractOcrLines(imgEl, options.onProgress, false).catch(() => [] as PdfTextLine[]),
  ]);

  const aiActive = layoutRegions.length > 0;
  let result: PageDetectionWithContinuation | null = null;

  if (initialLines.length > 0) {
    const source: DetectedQuestionBox["source"] = aiActive
      ? "ai"
      : hasDigitalText
        ? "text"
        : "ocr";
    const questions = buildBoxesFromLines(initialLines, analysis, layoutRegions, source);
    const firstQTop = questions.length > 0 ? questions[0].y : null;
    const leadingContinuation = detectLeadingContinuation(
      initialLines,
      analysis,
      layoutRegions,
      firstQTop,
      source
    );
    if (questions.length > 0 || leadingContinuation) {
      result = { questions, leadingContinuation };
    }
  }

  if (!hasDigitalText && (!result || needsBlurryRescue(result.questions, initialLines))) {
    options.onProgress?.("enhancing-blurry-scan", 0.5);
    const rescueLines = await extractOcrLines(imgEl, options.onProgress, true).catch(
      () => [] as PdfTextLine[]
    );
    if (rescueLines.length > 0) {
      const source: DetectedQuestionBox["source"] = aiActive ? "ai" : "ocr";
      const questions = buildBoxesFromLines(rescueLines, analysis, layoutRegions, source);
      const firstQTop = questions.length > 0 ? questions[0].y : null;
      const leadingContinuation = detectLeadingContinuation(
        rescueLines,
        analysis,
        layoutRegions,
        firstQTop,
        source
      );
      if (
        (questions.length > 0 || leadingContinuation) &&
        (!result || questions.length > result.questions.length)
      ) {
        result = { questions, leadingContinuation };
      }
    }
  }

  if (!result && aiActive) {
    const byAi = buildBoxesFromLayoutRegionsOnly(layoutRegions, analysis);
    if (byAi.length > 0) {
      result = { questions: byAi, leadingContinuation: null };
    }
  }

  if (!result) {
    result = {
      questions: analysis ? detectVisuallyFromInk(analysis) : [],
      leadingContinuation: null,
    };
  }

  pageContCache.set(imgEl, {
    src: imgSrc,
    w: natW,
    h: natH,
    digitalKey,
    result,
  });
  return cloneContResult(result);
}

/**
 * Vertically stitches 2+ cropped image fragments (e.g., stem on page N + choices/diagram
 * on page N+1) into a single crisp PNG image before pinning to the whiteboard.
 */
export async function stitchDataUrlsVertically(
  parts: Array<{ dataUrl: string; widthPx: number; heightPx: number }>,
  gapPx = 10
): Promise<{ dataUrl: string; widthPx: number; heightPx: number }> {
  if (parts.length === 0) {
    throw new Error("Không có mảnh ảnh nào để ghép.");
  }
  if (parts.length === 1) {
    return { ...parts[0] };
  }

  const loaded = await Promise.all(
    parts.map(
      (part) =>
        new Promise<{ img: HTMLImageElement; w: number; h: number }>((resolve, reject) => {
          const im = new Image();
          im.onload = () =>
            resolve({
              img: im,
              w: Math.max(1, im.naturalWidth || part.widthPx),
              h: Math.max(1, im.naturalHeight || part.heightPx),
            });
          im.onerror = () => reject(new Error("Không thể nạp ảnh để ghép vắt trang."));
          im.src = part.dataUrl;
        })
    )
  );

  const widthPx = Math.max(...loaded.map((l) => l.w));
  const heightPx =
    loaded.reduce((acc, l) => acc + l.h, 0) + Math.max(0, loaded.length - 1) * gapPx;

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { ...parts[0] };
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, widthPx, heightPx);

  let y = 0;
  for (const item of loaded) {
    ctx.drawImage(item.img, 0, y, item.w, item.h);
    y += item.h + gapPx;
  }

  return {
    dataUrl: canvas.toDataURL("image/png"),
    widthPx,
    heightPx,
  };
}
