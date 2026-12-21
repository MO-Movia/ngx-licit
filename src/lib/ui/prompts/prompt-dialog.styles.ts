/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

/**
 * Shared stylesheet for the licit prompt dialogs. Kept as a plain string so
 * every prompt component can inline it without duplicating CSS.
 */
export const PROMPT_DIALOG_STYLES = `
  :host {
    display: block;
    min-width: 320px;
    max-width: 640px;
    font-size: 13px;
  }
  .licit-prompt__field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 12px;
  }
  .licit-prompt__field label,
  .licit-prompt__field > span {
    font-weight: 600;
  }
  .licit-prompt__field input,
  .licit-prompt__field select,
  .licit-prompt__field textarea {
    font: inherit;
    padding: 6px 8px;
    border: 1px solid var(--mat-sys-outline);
    border-radius: 3px;
    background: var(--mat-sys-surface);
    color: var(--mat-sys-on-surface);
  }
  .licit-prompt__row {
    display: flex;
    gap: 12px;
  }
  .licit-prompt__row .licit-prompt__field {
    flex: 1;
  }
  .licit-prompt__error {
    color: var(--mat-sys-error);
    margin-bottom: 8px;
  }
  .licit-prompt__hint {
    opacity: 0.7;
    font-size: 11px;
  }
`;
