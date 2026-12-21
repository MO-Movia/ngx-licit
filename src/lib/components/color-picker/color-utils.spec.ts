/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  clamp,
  getHueCoordinates,
  getSaturationCoordinates,
  hexToRgb,
  hsvToRgb,
  isValidHexaCode,
  parseColor,
  rgbToHex,
  rgbToHsv,
} from './color-utils';

describe('color-utils', () => {
  describe('rgbToHex', () => {
    it('should convert to lowercase-free hex with zero padding', () => {
      expect(rgbToHex({ r: 255, g: 0, b: 0 })).toBe('#ff0000');
      expect(rgbToHex({ r: 0, g: 15, b: 255 })).toBe('#000fff');
      expect(rgbToHex({ r: 0, g: 0, b: 0 })).toBe('#000000');
    });
  });

  describe('hexToRgb', () => {
    it('should expand and parse hex strings', () => {
      expect(hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
      expect(hexToRgb('#000fff')).toEqual({ r: 0, g: 15, b: 255 });
    });
  });

  describe('rgbToHsv', () => {
    it('should convert primary colors', () => {
      expect(rgbToHsv({ r: 255, g: 0, b: 0 })).toEqual({
        h: 0,
        s: 100,
        v: 100,
      });
      expect(rgbToHsv({ r: 0, g: 255, b: 0 })).toEqual({
        h: 120,
        s: 100,
        v: 100,
      });
      expect(rgbToHsv({ r: 0, g: 0, b: 255 })).toEqual({
        h: 240,
        s: 100,
        v: 100,
      });
    });

    it('should map grays to zero saturation', () => {
      const hsv = rgbToHsv({ r: 128, g: 128, b: 128 });
      expect(hsv.h).toBe(0);
      expect(hsv.s).toBe(0);
      expect(hsv.v).toBeCloseTo(50.2, 1);
    });
  });

  describe('hsvToRgb', () => {
    it('should invert rgbToHsv for saturated hues', () => {
      expect(hsvToRgb({ h: 0, s: 100, v: 100 })).toEqual({
        r: 255,
        g: 0,
        b: 0,
      });
      expect(hsvToRgb({ h: 120, s: 100, v: 100 })).toEqual({
        r: 0,
        g: 255,
        b: 0,
      });
    });

    it('should produce grays for zero saturation', () => {
      const rgb = hsvToRgb({ h: 200, s: 0, v: 50 });
      expect(rgb.r).toBe(rgb.g);
      expect(rgb.g).toBe(rgb.b);
      expect(rgb.r).toBe(128);
    });
  });

  describe('round-trip', () => {
    it('should round-trip through hsv and hex', () => {
      const rgb = { r: 18, g: 52, b: 86 };
      expect(hsvToRgb(rgbToHsv(rgb))).toEqual(rgb);
      expect(hexToRgb(rgbToHex(rgb))).toEqual(rgb);
    });
  });

  describe('parseColor', () => {
    it('should derive all representations', () => {
      const color = parseColor({ h: 0, s: 100, v: 100 });
      expect(color.hex).toBe('#ff0000');
      expect(color.rgb).toEqual({ r: 255, g: 0, b: 0 });
      expect(color.hsv).toEqual({ h: 0, s: 100, v: 100 });
    });
  });

  describe('cursor coordinates', () => {
    it('should map saturation and inverted value', () => {
      expect(
        getSaturationCoordinates({ h: 0, s: 25, v: 80 }),
      ).toEqual([25, 20]);
    });

    it('should map hue onto the bar percentage', () => {
      expect(getHueCoordinates({ h: 180, s: 0, v: 0 })).toBe(50);
      expect(getHueCoordinates({ h: 360, s: 0, v: 0 })).toBe(100);
    });
  });

  describe('clamp', () => {
    it('should bound values', () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-5, 0, 10)).toBe(0);
      expect(clamp(15, 0, 10)).toBe(10);
    });
  });

  describe('isValidHexaCode', () => {
    it('should accept #rgb and #rrggbb', () => {
      expect(isValidHexaCode('#fff')).toBe(true);
      expect(isValidHexaCode('#FFAA00')).toBe(true);
      expect(isValidHexaCode('fff')).toBe(false);
      expect(isValidHexaCode('#ffff')).toBe(false);
      expect(isValidHexaCode('#gggggg')).toBe(false);
    });
  });
});
