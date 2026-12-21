/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

/** RGB color triplet. */
export interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

/** HSV color triplet. Hue 0-360, saturation/value 0-100. */
export interface ColorHSV {
  h: number;
  s: number;
  v: number;
}

/** A color expressed in all three representations. */
export interface Color {
  hex: string;
  rgb: ColorRGB;
  hsv: ColorHSV;
}

/**
 * Convert an RGB triplet to a `#rrggbb` hex string.
 * @param color - RGB components.
 * @returns Hex color string.
 */
export function rgbToHex(color: ColorRGB): string {
  const { r, g, b } = color;
  const hexR = r.toString(16);
  const hexG = g.toString(16);
  const hexB = b.toString(16);

  return (
    '#' +
    (hexR.length === 1 ? '0' + hexR : hexR) +
    (hexG.length === 1 ? '0' + hexG : hexG) +
    (hexB.length === 1 ? '0' + hexB : hexB)
  );
}

/**
 * Convert a `#rgb`/`#rrggbb` hex string to an RGB triplet.
 * @param color - Hex color string.
 * @returns RGB components.
 */
export function hexToRgb(color: string): ColorRGB {
  let r = 0;
  let g = 0;
  let b = 0;

  if (color.length === 4) {
    r = Number('0x' + color[1] + color[1]);
    g = Number('0x' + color[2] + color[2]);
    b = Number('0x' + color[3] + color[3]);
  } else if (color.length === 7) {
    r = Number('0x' + color[1] + color[2]);
    g = Number('0x' + color[3] + color[4]);
    b = Number('0x' + color[5] + color[6]);
  }

  return { r, g, b };
}

/**
 * Convert an RGB triplet to HSV.
 * @param color - RGB components (0-255).
 * @returns HSV components (h 0-360, s/v 0-100).
 */
export function rgbToHsv(color: ColorRGB): ColorHSV {
  const r = color.r / 255;
  const g = color.g / 255;
  const b = color.b / 255;

  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);

  let h: number;
  if (d) {
    if (max === r) {
      h = (g - b) / d + (g < b ? 6 : 0);
    } else if (max === g) {
      h = 2 + (b - r) / d;
    } else {
      h = 4 + (r - g) / d;
    }
    h *= 60;
  } else {
    h = 0;
  }

  const s = max ? (d / max) * 100 : 0;
  const v = max * 100;

  return { h, s, v };
}

/**
 * Convert an HSV triplet to RGB.
 * @param color - HSV components (h 0-360, s/v 0-100).
 * @returns RGB components (0-255).
 */
export function hsvToRgb(color: ColorHSV): ColorRGB {
  const { h } = color;
  const s = color.s / 100;
  const v = color.v / 100;

  const i = ~~(h / 60);
  const f = h / 60 - i;
  const p = v * (1 - s);
  const q = v * (1 - s * f);
  const t = v * (1 - s * (1 - f));
  const index = i % 6;

  const r = Math.round([v, q, p, p, t, v][index] * 255);
  const g = Math.round([t, v, v, q, p, p][index] * 255);
  const b = Math.round([p, p, t, v, v, q][index] * 255);

  return { r, g, b };
}

/**
 * Derive all three representations from an HSV triplet.
 * @param hsv - HSV components.
 * @returns The parsed color.
 */
export function parseColor(hsv: ColorHSV): Color {
  const rgb = hsvToRgb(hsv);
  const hex = rgbToHex(rgb);

  return { hex, rgb, hsv };
}

/**
 * Saturation-field cursor position as percentages — x = saturation,
 * y = inverted value.
 * @param hsv - HSV components.
 * @returns `[x, y]` percentages.
 */
export function getSaturationCoordinates(hsv: ColorHSV): [number, number] {
  return [hsv.s, 100 - hsv.v];
}

/**
 * Hue-bar cursor position as a percentage.
 * @param hsv - HSV components.
 * @returns Percent along the hue bar.
 */
export function getHueCoordinates(hsv: ColorHSV): number {
  return (hsv.h / 360) * 100;
}

/**
 * Constrain a number to `[min, max]`.
 * @param value - The number to clamp.
 * @param min - Lower bound.
 * @param max - Upper bound.
 * @returns The clamped value.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Whether a string is a valid `#rgb` or `#rrggbb` hex color.
 * @param value - String to test.
 * @returns True for valid hex colors.
 */
export function isValidHexaCode(value: string): boolean {
  return /(^#[0-9A-F]{6}$)|(^#[0-9A-F]{3}$)/i.test(value);
}

/** Swatches shown in the "More Colors" predefined selector (3 per row). */
export const DEFAULT_COLORS = [
  '#000000',
  '#424242',
  '#757575',
  '#bdbdbd',
  '#eeeeee',
  '#ffffff',
  '#b71c1c',
  '#e53935',
  '#e57373',
  '#1b5e20',
  '#43a047',
  '#81c784',
  '#0d47a1',
  '#1e88e5',
  '#64b5f6',
  '#f57f17',
  '#fdd835',
  '#fff176',
  '#4a148c',
  '#8e24aa',
  '#ba68c8',
  '#3e2723',
  '#6d4c41',
  '#a1887f',
];
