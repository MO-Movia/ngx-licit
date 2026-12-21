/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import * as ui from './index';

describe('ui/index', () => {
  it('should re-export the public UI API', () => {
    expect(ui.LicitUiHostService).toBeDefined();
    expect(ui.LicitContextMenuComponent).toBeDefined();
    expect(ui.LicitNodeHandleComponent).toBeDefined();
    expect(ui.LicitLinkTooltipComponent).toBeDefined();
    expect(ui.LicitResizeBoxComponent).toBeDefined();
    expect(ui.LicitColorPromptComponent).toBeDefined();
    expect(ui.LicitTableGridPromptComponent).toBeDefined();
    expect(ui.LicitDocLayoutPromptComponent).toBeDefined();
    expect(ui.LicitImageUrlPromptComponent).toBeDefined();
    expect(ui.LicitImageInlinePromptComponent).toBeDefined();
    expect(ui.LicitUploadPromptComponent).toBeDefined();
    expect(ui.LicitImageSizeFitPromptComponent).toBeDefined();
    expect(ui.LicitVideoPromptComponent).toBeDefined();
    expect(ui.LicitImageCropPromptComponent).toBeDefined();
    expect(ui.LicitStyleEditorPromptComponent).toBeDefined();
    expect(ui.LicitJsonEditorPromptComponent).toBeDefined();
    expect(ui.LicitCitationPromptComponent).toBeDefined();
    expect(ui.LicitCitationSearchPromptComponent).toBeDefined();
    expect(ui.LicitInfoIconPromptComponent).toBeDefined();
    expect(ui.LicitTableStylePromptComponent).toBeDefined();
    expect(ui.LicitAlertPromptComponent).toBeDefined();
  });
});
