/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { CommandGroup } from '@modusoperandi/licit-tiptap/licit';
import type { UICommand } from '@modusoperandi/licit-tiptap/core';

/**
 * One toolbar cluster — a record of `'[icon] Title'` labels mapped to
 * either a command (button) or nested command groups (dropdown menu).
 * Reordering the array and regrouping the entries is how hosts customize
 * the toolbar; the default is licit's `COMMAND_GROUPS`.
 */
export type LicitToolbarGroup = CommandGroup;

/**
 * Flat description of a toolbar entry for hosts that prefer
 * position/group metadata over nested records (mirrors the legacy
 * `ToolbarMenuConfig` custom-config shape).
 */
export interface LicitToolbarItem {
  /** Label in `'[icon] Title'` form (or plain text). */
  label: string;
  /** Command to run, or nested groups rendered as a dropdown. */
  command: UICommand | LicitToolbarGroup[];
  /** Cluster name — entries sharing a group render in one cluster. */
  group?: string;
  /** Sort position; entries without one keep declaration order. */
  position?: number;
}

/**
 * Convert a flat {@link LicitToolbarItem} list into the group-record shape
 * the toolbar renders. Items are sorted by `position` and clustered by
 * `group` (ungrouped entries land in `Ungrouped`).
 * @param items - The flat toolbar entries.
 * @returns Toolbar groups in render order.
 */
export function toToolbarGroups(
  items: readonly LicitToolbarItem[]
): LicitToolbarGroup[] {
  const ordered = [...items].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  );
  const clusters = new Map<string, LicitToolbarGroup>();
  for (const item of ordered) {
    const name = item.group ?? 'Ungrouped';
    let cluster = clusters.get(name);
    if (!cluster) {
      cluster = {};
      clusters.set(name, cluster);
    }
    cluster[item.label] = item.command;
  }
  return [...clusters.values()];
}

/** A parsed toolbar control — either a command button or a menu button. */
export interface LicitToolbarControl {
  /** Stable render key. */
  key: string;
  /** Material icon name parsed from the label, when present. */
  icon: string | null;
  /** Tooltip / accessible title. */
  title: string;
  /** Set for command buttons. */
  command?: UICommand;
  /** Set for menu buttons — the nested command groups. */
  menu?: LicitToolbarGroup[];
}
