/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import {
  Component,
  ChangeDetectionStrategy,
  computed,
  model,
  OnInit,
  output,
  input,
  signal,
} from '@angular/core';
import type { RecentColorRuntime } from '../../models/recent-color';
import { HeaderColors, standardColors } from './defaultColors';
import type { ColorHSV } from './color-utils';
import {
  clamp,
  DEFAULT_COLORS,
  getHueCoordinates,
  getSaturationCoordinates,
  hexToRgb,
  isValidHexaCode,
  parseColor,
  rgbToHsv,
} from './color-utils';

/**
 * A simple color picker component.
 */
@Component({
  imports: [],
  selector: 'licit-color-picker',
  templateUrl: './color-picker.component.html',
  styleUrls: ['./color-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoColorPickerComponent implements OnInit {
  /** Color picked by the user. */
  public selectedColorChanged = output<string>();

  /** Top line highlighted colors displayed above standard color pallet. */
  public HeaderColors = input<{ key: string; value: string }[][]>(HeaderColors);

  /** Color pallet displayed below head colors. */
  public standardColors =
    input<{ key: string; value: string }[][]>(standardColors);

  /** Swatches offered by the "More Colors" predefined selector. */
  public predefinedColors = input<string[]>(DEFAULT_COLORS);

  /**
   * Editor runtime used to load and persist recent colors — mirrors the
   * legacy color editor's `runtime` prop. When absent, the recent-colors row
   * only reflects picks made while this instance is alive.
   */
  public runtime = input<RecentColorRuntime | undefined>(undefined);

  /** Most recently picked colors by the user. */
  protected readonly recentColors = model<string[]>([]);

  /** Whether the "More Colors" view is showing instead of the palette. */
  protected readonly showMore = signal(false);

  /** Working color in the "More Colors" view, in HSV. */
  protected readonly hsv = signal<ColorHSV>(rgbToHsv(hexToRgb('#000000')));

  /** The working color in all three representations. */
  protected readonly parsedColor = computed(() => parseColor(this.hsv()));

  /** Saturation-field cursor position (`[x%, y%]`). */
  protected readonly satCoords = computed(() =>
    getSaturationCoordinates(this.hsv())
  );

  /** Hue-bar cursor position in percent. */
  protected readonly hueCoord = computed(() => getHueCoordinates(this.hsv()));

  /** Load persisted recent colors when a runtime is provided. */
  public ngOnInit(): void {
    void this.runtime()
      ?.getRecentColors?.()
      .then((colors) =>
        this.recentColors.set(
          colors
            .slice()
            .sort((a, b) => b.id - a.id)
            .map((c) => c.color)
        )
      );
  }

  protected emitSelectedColor(color: string): void {
    const updatedColors = [
      color,
      ...this.recentColors().filter((c) => c !== color),
    ];
    if (updatedColors.length > 9) {
      updatedColors.pop();
    }
    this.recentColors.set(updatedColors);
    void this.runtime()?.saveRecentColor?.(
      updatedColors.map((c, i) => ({ id: updatedColors.length - i, color: c }))
    );
    this.selectedColorChanged.emit(color);
  }

  /** Switch to the "More Colors" view. */
  protected openMore(): void {
    this.showMore.set(true);
  }

  /** Leave the "More Colors" view without applying the working color. */
  protected cancelMore(): void {
    this.showMore.set(false);
  }

  /** Apply the working color from the "More Colors" view. */
  protected confirmMore(): void {
    this.emitSelectedColor(this.parsedColor().hex);
  }

  /**
   * Pick a swatch in the predefined selector — becomes the working color.
   * @param color - Hex color string.
   */
  protected selectPredefined(color: string): void {
    this.hsv.set(rgbToHsv(hexToRgb(color)));
  }

  /**
   * Update hue from a click on the hue bar.
   * @param event - The mouse click.
   */
  protected onHueChange(event: MouseEvent): void {
    const { width, left } = (
      event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    const x = clamp(event.clientX - left, 0, width);
    const h = Math.round((x / width) * 360);
    this.hsv.set({ h, s: this.hsv().s, v: this.hsv().v });
  }

  /**
   * Nudge hue with the arrow keys while the hue bar has focus.
   * @param event - The keydown event.
   */
  protected onHueKeydown(event: KeyboardEvent): void {
    const delta =
      event.key === 'ArrowLeft' ? -3.6 : event.key === 'ArrowRight' ? 3.6 : 0;
    if (!delta) {
      return;
    }
    event.preventDefault();
    const h = clamp(this.hsv().h + delta, 0, 360);
    this.hsv.set({ h, s: this.hsv().s, v: this.hsv().v });
  }

  /**
   * Nudge saturation/value with the arrow keys while the field has focus.
   * @param event - The keydown event.
   */
  protected onSaturationKeydown(event: KeyboardEvent): void {
    const { h, s, v } = this.hsv();
    let ns = s;
    let nv = v;
    if (event.key === 'ArrowLeft') {
      ns = clamp(s - 1, 0, 100);
    } else if (event.key === 'ArrowRight') {
      ns = clamp(s + 1, 0, 100);
    } else if (event.key === 'ArrowUp') {
      nv = clamp(v + 1, 0, 100);
    } else if (event.key === 'ArrowDown') {
      nv = clamp(v - 1, 0, 100);
    } else {
      return;
    }
    event.preventDefault();
    this.hsv.set({ h, s: ns, v: nv });
  }

  /**
   * Update saturation/value from a click on the saturation field.
   * @param event - The mouse click.
   */
  protected onSaturationChange(event: MouseEvent): void {
    const { width, height, left, top } = (
      event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    const x = clamp(event.clientX - left, 0, width);
    const y = clamp(event.clientY - top, 0, height);
    const s = (x / width) * 100;
    const v = 100 - (y / height) * 100;
    this.hsv.set({ h: this.hsv().h, s, v });
  }

  /**
   * Update the working color from the hex input (when valid).
   * @param event - The input event.
   */
  protected onHexChange(event: Event): void {
    let val = (event.target as HTMLInputElement).value;
    if (!val.startsWith('#')) {
      val = '#' + val;
    }
    if (isValidHexaCode(val)) {
      this.hsv.set(rgbToHsv(hexToRgb(val)));
    }
  }

  /**
   * Update one RGB channel of the working color.
   * @param channel - Which channel to update.
   * @param event - The input event.
   */
  protected onRgbChange(channel: 'r' | 'g' | 'b', event: Event): void {
    const value = parseInt((event.target as HTMLInputElement).value) || 0;
    const rgb = { ...this.parsedColor().rgb };
    rgb[channel] = value;
    this.hsv.set(rgbToHsv(rgb));
  }
}
