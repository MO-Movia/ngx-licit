/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  nativeColorValue,
  normalizeCountInput,
  normalizeDimensionInput,
  normalizeMeasureInput,
  normalizeOptionalFontSizeInput,
  normalizeOptionalLetterSpacingInput,
  normalizeOptionalLetterSpacingPx,
  normalizeOptionalLineHeightInput,
  normalizeOptionalMeasureInput,
  normalizeOptionalPaddingInput,
  normalizeOptionalPositiveMeasureInput,
  normalizeOptionalPt,
  normalizeOptionalPx,
  normalizePaddingInput,
  normalizePaddingPx,
  normalizePositiveMeasureInput,
  normalizePx,
  parseNumber,
} from './table-editor-normalizers';

describe('table-editor-normalizers', () => {
  describe('parseNumber', () => {
    it('should parse plain and unit-suffixed numbers', () => {
      expect(parseNumber('12')).toBe(12);
      expect(parseNumber('12.5px')).toBe(12.5);
      expect(parseNumber('-3pt')).toBe(-3);
      expect(parseNumber('4 pt')).toBe(4);
    });

    it('should return NaN for empty or non-numeric input', () => {
      expect(parseNumber(undefined)).toBeNaN();
      expect(parseNumber(null)).toBeNaN();
      expect(parseNumber('abc')).toBeNaN();
    });
  });

  describe('normalizePaddingInput', () => {
    it('should keep unitless numbers', () => {
      expect(normalizePaddingInput('4')).toBe('4');
      expect(normalizePaddingInput('2.5')).toBe('2.5');
    });

    it('should convert absolute units to px', () => {
      expect(normalizePaddingInput('4pt')).toBe('5.3333');
      expect(normalizePaddingInput('1in')).toBe('96');
      expect(normalizePaddingInput('1pc')).toBe('16');
      expect(normalizePaddingInput('2.54cm')).toBe('96');
      expect(normalizePaddingInput('25.4mm')).toBe('96');
      expect(normalizePaddingInput('101.6q')).toBe('96');
    });

    it('should fall back to the numeric value for non-absolute units', () => {
      expect(normalizePaddingInput('2em')).toBe('2');
    });

    it('should clamp negative and invalid values to 0', () => {
      expect(normalizePaddingInput('-4px')).toBe('0');
      expect(normalizePaddingInput('abc')).toBe('0');
    });
  });

  describe('normalizeOptionalPaddingInput', () => {
    it('should keep empty values empty', () => {
      expect(normalizeOptionalPaddingInput('')).toBe('');
      expect(normalizeOptionalPaddingInput('   ')).toBe('');
      expect(normalizeOptionalPaddingInput(undefined)).toBe('');
    });

    it('should normalize non-empty values', () => {
      expect(normalizeOptionalPaddingInput('4px')).toBe('4');
    });
  });

  describe('normalizeOptionalFontSizeInput', () => {
    it('should keep empty or invalid values empty', () => {
      expect(normalizeOptionalFontSizeInput('')).toBe('');
      expect(normalizeOptionalFontSizeInput(undefined)).toBe('');
      expect(normalizeOptionalFontSizeInput('abc')).toBe('');
      expect(normalizeOptionalFontSizeInput('0')).toBe('');
      expect(normalizeOptionalFontSizeInput('-2')).toBe('');
    });

    it('should preserve unitless point values', () => {
      expect(normalizeOptionalFontSizeInput('12')).toBe('12');
    });

    it('should convert absolute units to points', () => {
      expect(normalizeOptionalFontSizeInput('12pt')).toBe('12');
      expect(normalizeOptionalFontSizeInput('16px')).toBe('12');
      expect(normalizeOptionalFontSizeInput('1in')).toBe('72');
    });

    it('should return empty for relative units', () => {
      expect(normalizeOptionalFontSizeInput('2em')).toBe('');
    });
  });

  describe('normalizeDimensionInput', () => {
    it('should round to a non-negative whole number', () => {
      expect(normalizeDimensionInput('12.6px')).toBe('13');
      expect(normalizeDimensionInput('-4')).toBe('0');
      expect(normalizeDimensionInput('abc')).toBe('0');
    });
  });

  describe('normalizeCountInput', () => {
    it('should return a non-negative whole number', () => {
      expect(normalizeCountInput('3')).toBe(3);
      expect(normalizeCountInput('abc')).toBe(0);
    });
  });

  describe('normalizeMeasureInput', () => {
    it('should clamp to a non-negative measurement', () => {
      expect(normalizeMeasureInput('2.5')).toBe('2.5');
      expect(normalizeMeasureInput('-1')).toBe('0');
      expect(normalizeMeasureInput('abc')).toBe('0');
    });
  });

  describe('normalizeOptionalMeasureInput', () => {
    it('should keep empty values empty and normalize others', () => {
      expect(normalizeOptionalMeasureInput('')).toBe('');
      expect(normalizeOptionalMeasureInput(undefined)).toBe('');
      expect(normalizeOptionalMeasureInput('7px')).toBe('7');
    });
  });

  describe('normalizePositiveMeasureInput', () => {
    it('should return positive values or the fallback', () => {
      expect(normalizePositiveMeasureInput('5', 'fb')).toBe('5');
      expect(normalizePositiveMeasureInput('0', 'fb')).toBe('fb');
      expect(normalizePositiveMeasureInput('-2', 'fb')).toBe('fb');
      expect(normalizePositiveMeasureInput('abc', 'fb')).toBe('fb');
    });
  });

  describe('normalizeOptionalPositiveMeasureInput', () => {
    it('should keep empty values empty and normalize others', () => {
      expect(normalizeOptionalPositiveMeasureInput('', 'fb')).toBe('');
      expect(normalizeOptionalPositiveMeasureInput('3', 'fb')).toBe('3');
    });
  });

  describe('normalizeOptionalLetterSpacingInput', () => {
    it('should keep empty values empty and map normal to 0', () => {
      expect(normalizeOptionalLetterSpacingInput('', '12')).toBe('');
      expect(normalizeOptionalLetterSpacingInput('normal', '12')).toBe('0');
      expect(normalizeOptionalLetterSpacingInput('NORMAL', '12')).toBe('0');
    });

    it('should keep unitless and px values', () => {
      expect(normalizeOptionalLetterSpacingInput('2', '12')).toBe('2');
      expect(normalizeOptionalLetterSpacingInput('1.5px', '12')).toBe('1.5');
    });

    it('should resolve em against the font size', () => {
      expect(normalizeOptionalLetterSpacingInput('0.5em', '12')).toBe('8');
      expect(normalizeOptionalLetterSpacingInput('0.5em', '16px')).toBe('8');
      expect(normalizeOptionalLetterSpacingInput('0.5em', 'abc')).toBe('');
      expect(normalizeOptionalLetterSpacingInput('0.5em', '-1')).toBe('');
    });

    it('should resolve rem against 16px', () => {
      expect(normalizeOptionalLetterSpacingInput('2rem', '12')).toBe('32');
    });

    it('should convert other absolute units and reject unknown ones', () => {
      expect(normalizeOptionalLetterSpacingInput('6pt', '12')).toBe('8');
      expect(normalizeOptionalLetterSpacingInput('3zz', '12')).toBe('');
      expect(normalizeOptionalLetterSpacingInput('abc', '12')).toBe('');
    });
  });

  describe('normalizeOptionalLineHeightInput', () => {
    it('should keep empty values empty and map normal to the fallback', () => {
      expect(normalizeOptionalLineHeightInput('', '12', 'fb')).toBe('');
      expect(normalizeOptionalLineHeightInput('normal', '12', 'fb')).toBe('fb');
    });

    it('should fall back on invalid or non-positive values', () => {
      expect(normalizeOptionalLineHeightInput('abc', '12', 'fb')).toBe('fb');
      expect(normalizeOptionalLineHeightInput('0', '12', 'fb')).toBe('fb');
      expect(normalizeOptionalLineHeightInput('-1', '12', 'fb')).toBe('fb');
    });

    it('should keep unitless and em ratios', () => {
      expect(normalizeOptionalLineHeightInput('1.5', '12', 'fb')).toBe('1.5');
      expect(normalizeOptionalLineHeightInput('1.2em', '12', 'fb')).toBe('1.2');
    });

    it('should treat percentages as ratios', () => {
      expect(normalizeOptionalLineHeightInput('150%', '12', 'fb')).toBe('1.5');
    });

    it('should divide absolute line height by the font size', () => {
      expect(normalizeOptionalLineHeightInput('16px', '16px', 'fb')).toBe('1');
      expect(normalizeOptionalLineHeightInput('24pt', '12pt', 'fb')).toBe('2');
    });

    it('should fall back when the font size is unusable', () => {
      expect(normalizeOptionalLineHeightInput('16px', 'abc', 'fb')).toBe('fb');
      expect(normalizeOptionalLineHeightInput('16px', '0', 'fb')).toBe('fb');
      expect(normalizeOptionalLineHeightInput('16px', '2em', 'fb')).toBe('fb');
      expect(normalizeOptionalLineHeightInput('4zz', '12', 'fb')).toBe('fb');
    });
  });

  describe('normalizePx', () => {
    it('should convert to a non-negative pixel string', () => {
      expect(normalizePx('4')).toBe('4px');
      expect(normalizePx('4.6')).toBe('5px');
      expect(normalizePx('-2')).toBe('0px');
      expect(normalizePx('abc')).toBe('0px');
    });
  });

  describe('normalizePaddingPx', () => {
    it('should convert padding values to px', () => {
      expect(normalizePaddingPx('4pt')).toBe('5.3333px');
    });
  });

  describe('normalizeOptionalPx', () => {
    it('should keep empty values empty and convert others', () => {
      expect(normalizeOptionalPx('')).toBe('');
      expect(normalizeOptionalPx(undefined)).toBe('');
      expect(normalizeOptionalPx('3')).toBe('3px');
    });
  });

  describe('normalizeOptionalLetterSpacingPx', () => {
    it('should preserve signed decimals and reject invalid input', () => {
      expect(normalizeOptionalLetterSpacingPx('')).toBe('');
      expect(normalizeOptionalLetterSpacingPx(undefined)).toBe('');
      expect(normalizeOptionalLetterSpacingPx('-0.5')).toBe('-0.5px');
      expect(normalizeOptionalLetterSpacingPx('abc')).toBe('');
    });
  });

  describe('normalizeOptionalPt', () => {
    it('should keep empty values empty and append pt', () => {
      expect(normalizeOptionalPt('')).toBe('');
      expect(normalizeOptionalPt('12')).toBe('12pt');
    });
  });

  describe('nativeColorValue', () => {
    it('should expand short hex colors', () => {
      expect(nativeColorValue('#abc')).toBe('#aabbcc');
      expect(nativeColorValue('#ABC')).toBe('#aabbcc');
    });

    it('should convert rgb and rgba colors', () => {
      expect(nativeColorValue('rgb(255, 0, 0)')).toBe('#ff0000');
      expect(nativeColorValue('rgba(0, 128, 255, 0.5)')).toBe('#0080ff');
      expect(nativeColorValue('rgb(300, 0, 0)')).toBe('#ff0000');
    });

    it('should pass through six-digit hex colors', () => {
      expect(nativeColorValue('#ABCDEF')).toBe('#abcdef');
      expect(nativeColorValue('#123456')).toBe('#123456');
    });

    it('should fall back for invalid input', () => {
      expect(nativeColorValue('red')).toBe('#000000');
      expect(nativeColorValue('#abcd')).toBe('#000000');
      expect(nativeColorValue(null)).toBe('#000000');
      expect(nativeColorValue(undefined)).toBe('#000000');
      expect(nativeColorValue('red', '#ffffff')).toBe('#ffffff');
    });
  });
});
