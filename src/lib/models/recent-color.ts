/**
 * @license MIT
 * @copyright Copyright 2025 Modus Operandi Inc. All Rights Reserved.
 */

export interface RecentColor {
  id: number;
  color: string;
}

/**
 * The slice of an editor runtime the color picker needs to load and persist
 * recent colors — mirrors the legacy color editor's `runtime` prop contract
 * (`getRecentColors`/`saveRecentColor`).
 */
export interface RecentColorRuntime {
  getRecentColors?: () => Promise<RecentColor[]>;
  saveRecentColor?: (colors: RecentColor[]) => Promise<unknown>;
}
