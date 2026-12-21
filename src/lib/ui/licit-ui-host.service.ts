/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import { inject, Injectable, Type } from '@angular/core';
import type { ComponentRef, OutputRefSubscription } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import type { Transaction } from '@tiptap/pm/state';
import type { Transform } from '@tiptap/pm/transform';
import type { EditorView } from '@tiptap/pm/view';
import { DynamicComponentService } from '../dynamic-ui';
import type { EditorRuntime } from '../models/editor-runtime';
import { LicitContextMenuComponent } from './context-menu/context-menu.component';
import { LicitNodeHandleComponent } from './node-handle/node-handle.component';
import { LicitLinkTooltipComponent } from './link-tooltip/link-tooltip.component';
import { LicitResizeBoxComponent } from './resize-box/resize-box.component';
import { LicitColorPromptComponent } from './prompts/color-prompt.component';
import { LicitTableGridPromptComponent } from './prompts/table-grid-prompt.component';
import { LicitDocLayoutPromptComponent } from './prompts/doc-layout-prompt.component';
import { LicitImageUrlPromptComponent } from './prompts/image-url-prompt.component';
import { LicitImageInlinePromptComponent } from './prompts/image-inline-prompt.component';
import { LicitUploadPromptComponent } from './prompts/upload-prompt.component';
import { LicitImageSizeFitPromptComponent } from './prompts/image-size-fit-prompt.component';
import { LicitVideoPromptComponent } from './prompts/video-prompt.component';
import { LicitImageCropPromptComponent } from './prompts/image-crop-prompt.component';
import { LicitStyleEditorPromptComponent } from './prompts/style-editor-prompt.component';
import { LicitJsonEditorPromptComponent } from './prompts/json-editor-prompt.component';
import { LicitCitationPromptComponent } from './prompts/citation-prompt.component';
import { LicitCitationSearchPromptComponent } from './prompts/citation-search-prompt.component';
import { LicitInfoIconPromptComponent } from './prompts/info-icon-prompt.component';
import { LicitTableStylePromptComponent } from './prompts/table-style-prompt.component';
import { LicitAlertPromptComponent } from './prompts/alert-prompt.component';
import type {
  AlertPromptRequest,
  CapcoMenuUiRequest,
  CitationPromptRequest,
  CitationSearchPromptRequest,
  CitationSubMenuUiRequest,
  ColorPromptRequest,
  DocLayoutPromptRequest,
  EditorUiHost,
  FloatingMenuContext,
  FloatingMenuItem,
  FloatingMenuMountUiRequest,
  FloatingMenuUiRequest,
  ImageCropPromptRequest,
  ImageInlinePromptRequest,
  ImageSizeFitPromptRequest,
  ImageUploadPromptRequest,
  ImageUrlPromptRequest,
  InfoIconPromptRequest,
  InfoSubMenuUiRequest,
  JsonEditorPromptRequest,
  LinkTooltipUiRequest,
  ListTypeMenuUiRequest,
  ResizeBoxUiRequest,
  NodeHandleUiRequest,
  StyleEditorPromptRequest,
  StylesMenuUiRequest,
  TableCellMenuUiRequest,
  TableGridPromptRequest,
  TableStylePromptRequest,
  UiCommandLike,
  UiCommandMenuEntry,
  UiHandle,
  UiMenuItem,
  UiMenuRequest,
  UiPoint,
  VideoPromptRequest,
  VideoUploadPromptRequest,
} from './ui-host.types';

/** z-index used for anchored surfaces rendered on `document.body`. */
const SURFACE_Z_INDEX = 50001;
/** Viewport margin kept around anchored surfaces. */
const VIEWPORT_MARGIN = 8;

interface AnchorOptions {
  anchor?: HTMLElement | null;
  contextPos?: UiPoint;
  preferAbove?: boolean;
}

/**
 * A mounted anchored surface plus the handle exposed to licit. `destroy()`
 * tears down DOM/listeners idempotently; `onDismiss` runs when the user
 * dismisses the surface (outside pointerdown / Escape) before teardown.
 */
interface AnchoredSurface<T = unknown> {
  ref: ComponentRef<T>;
  hostEl: HTMLElement;
  destroy: () => void;
}

interface MountedMenu {
  handle: UiHandle;
  hostEl: HTMLElement;
}

/**
 * Angular implementation of the licit `EditorUiHost` contract (see
 * `src/licit/uiHost.ts` in `@modusoperandi/licit-tiptap`). Supplies every
 * anchored surface (menus, link tooltip, resize decoration) and prompt
 * dialog the headless editor requests. Register it on the runtime passed to
 * `createLicitEditor` via `runtime.setUiHost(...)` — `LicitEditorComponent`
 * does this automatically.
 */
@Injectable({
  providedIn: 'root',
})
export class LicitUiHostService implements EditorUiHost {
  private readonly components = inject(DynamicComponentService);
  private readonly dialog = inject(MatDialog);

  private runtime?: EditorRuntime;
  private readonly surfaces = new Set<AnchoredSurface>();

  /**
   * Remember the editor runtime so upload prompts can delegate to
   * `uploadImage`/`uploadVideo` when available. Called automatically by
   * `LicitEditorComponent` when the host is registered.
   * @param runtime - The runtime passed to `createLicitEditor`.
   */
  public setRuntime(runtime: EditorRuntime | undefined): void {
    this.runtime = runtime;
  }

  // ------------------------------------------------------------------
  // Anchored surfaces
  // ------------------------------------------------------------------

  /**
   * Open the floating (paragraph handle) menu. Feature items are adapted
   * into {@link UiMenuItem} entries before rendering.
   * @param req - The floating menu request.
   * @returns The mounted surface handle.
   */
  public openFloatingMenu(req: FloatingMenuUiRequest): UiHandle {
    const items = this.floatingMenuItems(
      req.items,
      req.context,
      req.isReadonly
    );
    return this.openAnchoredMenu(
      { ...req, items },
      { ariaLabel: 'Insert menu' }
    ).handle;
  }

  /**
   * Render the floating menu inside a shell already owned and positioned by
   * the orchestrating licit-tiptap floating-menu extension.
   * @param req - The embedded floating-menu mount request.
   * @returns A handle that tears down the embedded Angular component.
   */
  public mountFloatingMenu(req: FloatingMenuMountUiRequest): UiHandle {
    const items = this.floatingMenuItems(
      req.items,
      req.context,
      req.isReadonly
    );
    req.element.replaceChildren();
    const mountPoint = document.createElement('div');
    req.element.appendChild(mountPoint);
    const ref = this.components.createComponent(
      LicitContextMenuComponent,
      mountPoint,
      { items, ariaLabel: 'Insert menu' }
    );
    ref.changeDetectorRef.detectChanges();

    const subscriptions: OutputRefSubscription[] = [];
    let closed = false;
    const handle: UiHandle = {
      update: (props: unknown) => this.updateInputs(ref, props),
      close: () => {
        if (closed) {
          return;
        }
        closed = true;
        subscriptions.forEach((sub) => sub.unsubscribe());
        ref.destroy();
        mountPoint.remove();
      },
      destroy: () => handle.close(),
    };
    subscriptions.push(
      ref.instance.itemSelected.subscribe((item) => {
        handle.close();
        item.onClick?.();
      }),
      ref.instance.secondaryAction.subscribe((event) =>
        event.item.onSecondaryAction?.(event.anchor)
      )
    );
    return handle;
  }

  /**
   * Adapt floating-menu feature items into renderable menu entries,
   * preserving nested submenu structure recursively.
   * @param items - Feature items supplied by licit.
   * @param context - Context forwarded to item callbacks.
   * @param isReadonly - Whether read-only filtering applies.
   * @returns Normalized host menu items.
   */
  private floatingMenuItems(
    items: FloatingMenuItem[],
    context: FloatingMenuContext,
    isReadonly: boolean
  ): UiMenuItem[] {
    return items
      .filter((item) => !isReadonly || item.showInReadOnly)
      .map((item) => ({
        id: item.id,
        label: item.label,
        disabled: item.isEnabled ? !item.isEnabled(context) : false,
        onClick: item.onClick
          ? () => item.onClick?.(context)
          : undefined,
        items: item.items
          ? this.floatingMenuItems(item.items, context, isReadonly)
          : undefined,
      }));
  }

  /**
   * Open the CAPCO right-click menu at the pointer position.
   * @param req - The CAPCO menu request.
   * @returns The mounted surface handle.
   */
  public openCapcoMenu(req: CapcoMenuUiRequest): UiHandle {
    return this.openAnchoredMenu(req, { ariaLabel: 'CAPCO menu' }).handle;
  }

  /**
   * Open the link hover tooltip above the link element.
   * @param req - The link tooltip request.
   * @returns The mounted surface handle.
   */
  public openLinkTooltip(req: LinkTooltipUiRequest): UiHandle {
    const surface = this.mountAnchored(
      LicitLinkTooltipComponent,
      { href: req.href },
      { anchor: req.anchor, preferAbove: true }
    );
    const instance = surface.ref.instance;
    const subscriptions: OutputRefSubscription[] = [];
    const handle = this.surfaceHandle(surface, subscriptions, () =>
      req.onClose()
    );
    const dismiss = (): void => {
      req.onCancel(req.editorView);
      handle.close();
    };
    // Dismissal (outside click / Escape) counts as a cancel for this surface.
    surface.destroy = dismiss;
    subscriptions.push(
      instance.openLink.subscribe(() => req.onOpen(req.editorView)),
      instance.editLink.subscribe(() => {
        req.onEdit(req.editorView);
        handle.close();
      }),
      instance.removeLink.subscribe(() => {
        req.onRemove(req.editorView);
        handle.close();
      }),
      instance.cancelTooltip.subscribe(() => dismiss())
    );
    return handle;
  }

  /**
   * Open the citation hover submenu (edit/remove).
   * @param req - The citation submenu request.
   * @returns The mounted surface handle.
   */
  public openCitationSubMenu(req: CitationSubMenuUiRequest): UiHandle {
    const items: UiMenuItem[] = [
      {
        id: 'edit',
        label: 'Edit citation',
        disabled: !req.editable,
        onClick: req.onEdit,
      },
      {
        id: 'remove',
        label: 'Remove citation',
        disabled: !req.editable,
        onClick: req.onRemove,
      },
    ];
    const { handle, hostEl } = this.openAnchoredMenu(
      { anchor: req.anchor, items, onClose: req.onCancel },
      { ariaLabel: 'Citation menu' }
    );
    this.bindMouseOut(hostEl, req.onMouseOut, handle);
    return handle;
  }

  /**
   * Open the info-icon hover submenu (edit/remove).
   * @param req - The info submenu request.
   * @returns The mounted surface handle.
   */
  public openInfoSubMenu(req: InfoSubMenuUiRequest): UiHandle {
    const items: UiMenuItem[] = [
      { id: 'edit', label: 'Edit info icon', onClick: req.onEdit },
      { id: 'remove', label: 'Remove info icon', onClick: req.onRemove },
    ];
    const { handle, hostEl } = this.openAnchoredMenu(
      { anchor: req.anchor, items, onClose: () => undefined },
      { ariaLabel: 'Info icon menu' }
    );
    this.bindMouseOut(hostEl, req.onMouseOut, handle);
    return handle;
  }

  /**
   * Open the custom-style dropdown with the active style highlighted.
   * @param req - The styles menu request.
   * @returns The mounted surface handle.
   */
  public openStylesMenu(req: StylesMenuUiRequest): UiHandle {
    return this.openAnchoredMenu(req, {
      activeId: req.activeStyleName,
      ariaLabel: 'Styles menu',
      searchable: req.searchable,
      filterPlaceholder: req.searchable ? 'Search styles…' : undefined,
    }).handle;
  }

  /**
   * Open the list-style-type dropdown with the active type highlighted.
   * @param req - The list type menu request.
   * @returns The mounted surface handle.
   */
  public openListTypeMenu(req: ListTypeMenuUiRequest): UiHandle {
    return this.openAnchoredMenu(req, {
      activeId: req.active,
      ariaLabel: 'List type menu',
    }).handle;
  }

  /**
   * Open a generic anchored menu (also used for table cell menus and other
   * feature menus that already carry {@link UiMenuItem}s).
   * @param req - The menu request.
   * @returns The mounted surface handle.
   */
  public openMenu(req: UiMenuRequest): UiHandle {
    return this.openAnchoredMenu(req, {
      activeId: req.activeId,
      ariaLabel: 'Menu',
    }).handle;
  }

  /**
   * Mount the table-cell options trigger at the cell's top-right corner;
   * activating it opens the command-group dropdown.
   * @param req - The table cell menu request.
   * @returns The mounted surface handle.
   */
  public openTableCellMenu(req: TableCellMenuUiRequest): UiHandle {
    const view = req.editorView;
    const items = this.tableCommandMenuItems(req.commandGroups, view);

    const hostEl = document.createElement('div');
    hostEl.style.position = 'fixed';
    hostEl.style.zIndex = String(SURFACE_Z_INDEX);
    document.body.appendChild(hostEl);
    const ref = this.components.createComponent(
      LicitNodeHandleComponent,
      hostEl,
      { label: 'Table options', icon: 'caretDown' }
    );
    ref.changeDetectorRef.detectChanges();

    const anchorRect = req.anchor.getBoundingClientRect();
    const hostRect = hostEl.getBoundingClientRect();
    hostEl.style.top = `${anchorRect.top + 2}px`;
    hostEl.style.left = `${anchorRect.right - hostRect.width - 2}px`;

    const surface: AnchoredSurface = { ref, hostEl, destroy: () => undefined };
    surface.destroy = () => {
      ref.destroy();
      hostEl.remove();
      this.surfaces.delete(surface);
    };
    this.surfaces.add(surface);
    const subscriptions: OutputRefSubscription[] = [];
    const handle = this.surfaceHandle(surface, subscriptions, () =>
      req.onClose()
    );
    subscriptions.push(
      ref.instance.activate.subscribe((anchor: HTMLElement) =>
        this.openAnchoredMenu(
          { anchor, items, onClose: () => undefined },
          { ariaLabel: 'Table cell menu' }
        )
      )
    );
    return handle;
  }

  /**
   * Convert table command groups into menu items, preserving nested group
   * arrays as flyout submenus. Top-level group boundaries become separators.
   * @param groups - Command groups supplied by the table-cell menu plugin.
   * @param view - Editor view the commands execute against.
   * @returns The normalized menu items.
   */
  private tableCommandMenuItems(
    groups: Array<Record<string, UiCommandMenuEntry>>,
    view: EditorView
  ): UiMenuItem[] {
    const items: UiMenuItem[] = [];
    groups.forEach((group, groupIndex) => {
      let first = true;
      for (const [label, entry] of Object.entries(group)) {
        const item = this.tableCommandMenuItem(label, entry, view);
        if (!item) {
          continue;
        }
        item.separatorBefore = groupIndex > 0 && first;
        items.push(item);
        first = false;
      }
    });
    return items;
  }

  /**
   * Convert one table command-group entry into either a leaf menu item or a
   * submenu parent.
   * @param label - User-visible item label.
   * @param entry - Leaf command or nested command groups.
   * @param view - Editor view the commands execute against.
   * @returns The converted menu item, or undefined for an empty submenu.
   */
  private tableCommandMenuItem(
    label: string,
    entry: UiCommandMenuEntry,
    view: EditorView
  ): UiMenuItem | undefined {
    if (Array.isArray(entry)) {
      const children = this.tableCommandMenuItems(entry, view);
      return children.length
        ? { label, items: children }
        : undefined;
    }
    const command: UiCommandLike = entry;
    return {
      label,
      disabled: command.isEnabled ? !command.isEnabled(view.state) : false,
      onClick: () => {
        command.execute?.(
          view.state,
          (tr: Transform) => view.dispatch(tr as Transaction),
          view,
          undefined
        );
      },
    };
  }

  /**
   * Render a trigger handle into the node view's anchor container.
   * @param req - The node handle request.
   * @returns The mounted surface handle.
   */
  public attachNodeHandle(req: NodeHandleUiRequest): UiHandle {
    const ref = this.components.createComponent(
      LicitNodeHandleComponent,
      req.container,
      { label: req.label, icon: req.icon }
    );
    ref.changeDetectorRef.detectChanges();
    const subscription = ref.instance.activate.subscribe(
      (anchor: HTMLElement) => req.onTrigger(anchor)
    );
    let closed = false;
    const handle: UiHandle = {
      update: (props: unknown) => this.updateInputs(ref, props),
      close: () => {
        if (!closed) {
          closed = true;
          subscription.unsubscribe();
          ref.destroy();
        }
      },
      destroy: () => handle.close(),
    };
    return handle;
  }

  /**
   * Mount the resize-box decoration over the media container supplied by the
   * node view.
   * @param req - The resize box request.
   * @returns The mounted surface handle.
   */
  public attachResizeBox(req: ResizeBoxUiRequest): UiHandle {
    const container = req.container;
    const previousPosition = container.style.position;
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    const hostEl = document.createElement('div');
    container.appendChild(hostEl);
    const ref = this.components.createComponent(
      LicitResizeBoxComponent,
      hostEl,
      {
        width: req.width,
        height: req.height,
        minWidth: req.minWidth ?? 20,
        minHeight: req.minHeight ?? 20,
      }
    );
    ref.changeDetectorRef.detectChanges();
    const subscriptions = [
      ref.instance.resizing.subscribe((size) => req.onResize(size)),
    ];
    const surface: AnchoredSurface = {
      ref,
      hostEl,
      destroy: () => undefined,
    };
    let closed = false;
    const handle: UiHandle = {
      update: (props: unknown) => this.updateInputs(ref, props),
      close: () => {
        if (closed) {
          return;
        }
        closed = true;
        subscriptions.forEach((sub) => sub.unsubscribe());
        ref.destroy();
        hostEl.remove();
        container.style.position = previousPosition;
        this.surfaces.delete(surface);
        req.onClose();
      },
      destroy: () => handle.close(),
    };
    subscriptions.push(
      ref.instance.dismissRequested.subscribe(() => handle.close())
    );
    surface.destroy = () => handle.close();
    this.surfaces.add(surface);
    return handle;
  }

  // ------------------------------------------------------------------
  // Prompts
  // ------------------------------------------------------------------

  /**
   * Open the color picker prompt.
   * @param req - The color prompt request.
   * @returns `{color, selectedOption}` or `undefined` on cancel.
   */
  public promptColor(req: ColorPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitColorPromptComponent, {
      ...req,
      runtime: this.runtime,
    });
  }

  /**
   * Open the table grid-size picker.
   * @param req - The table grid request.
   * @returns `{rows, cols}` or `undefined` on cancel.
   */
  public promptTableGrid(req: TableGridPromptRequest): Promise<unknown> {
    return this.openPrompt(
      LicitTableGridPromptComponent,
      req,
      undefined,
      undefined,
      // Top-anchored: the grid expands downward/rightward on hover, so a
      // centered surface would re-center and move cells out from under the
      // pointer mid-interaction.
      { top: '12vh' }
    );
  }

  /**
   * Open the document layout editor.
   * @param req - The doc layout request.
   * @returns Merged doc attrs or `undefined` on cancel.
   */
  public promptDocLayout(req: DocLayoutPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitDocLayoutPromptComponent, req, '480px');
  }

  /**
   * Open the image URL entry dialog.
   * @param req - The image URL request.
   * @returns `{src, alt, title}` or `undefined` on cancel.
   */
  public promptImageUrl(req: ImageUrlPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitImageUrlPromptComponent, req);
  }

  /**
   * Open the image upload dialog and upload the picked file through the
   * registered runtime (falling back to a data URL).
   * @param req - The image upload request.
   * @returns The uploaded `ImageLike`-shaped value or `undefined` on cancel.
   */
  public async promptImageUpload(
    req: ImageUploadPromptRequest
  ): Promise<unknown> {
    const file = await this.openPrompt(LicitUploadPromptComponent, {
      title: 'Upload Image',
      label: 'Image file',
      accept: 'image/*',
      ...req,
    });
    if (!(file instanceof File)) {
      return undefined;
    }
    if (this.runtime?.uploadImage) {
      return this.runtime.uploadImage(file);
    }
    return this.fileToImageLike(file);
  }

  /**
   * Open the inline image editor.
   * @param req - The inline image request.
   * @returns `{src, alt, title, width, height}` or `undefined` on cancel.
   */
  public promptImageInline(req: ImageInlinePromptRequest): Promise<unknown> {
    return this.openPrompt(LicitImageInlinePromptComponent, req);
  }

  /**
   * Open the image size/fit editor.
   * @param req - The size-fit request.
   * @returns `{width, height}` or `undefined` on cancel.
   */
  public promptImageSizeFit(
    req: ImageSizeFitPromptRequest
  ): Promise<unknown> {
    return this.openPrompt(LicitImageSizeFitPromptComponent, req);
  }

  /**
   * Open the video properties editor.
   * @param req - The video request.
   * @returns The `VideoEditorState`-shaped result or `undefined` on cancel.
   */
  public promptVideo(req: VideoPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitVideoPromptComponent, req);
  }

  /**
   * Open the video upload dialog and upload the picked file through the
   * registered runtime (falling back to an object URL).
   * @param req - The video upload request.
   * @returns The uploaded result or `undefined` on cancel.
   */
  public async promptVideoUpload(
    req: VideoUploadPromptRequest
  ): Promise<unknown> {
    const file = await this.openPrompt(LicitUploadPromptComponent, {
      title: 'Upload Video',
      label: 'Video file',
      accept: 'video/*',
      ...req,
    });
    if (!(file instanceof File)) {
      return undefined;
    }
    if (this.runtime?.uploadVideo) {
      return this.runtime.uploadVideo(file);
    }
    return { src: URL.createObjectURL(file) };
  }

  /**
   * Open the image crop dialog.
   * @param req - The image crop request.
   * @returns `{crop, cropData, croppedBase64}` or `undefined` on cancel.
   */
  public promptImageCrop(req: ImageCropPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitImageCropPromptComponent, req, '640px');
  }

  /**
   * Open the custom-style editor.
   * @param req - The style editor request.
   * @returns The edited `Style`-shaped result or `undefined` on cancel.
   */
  public promptStyleEditor(req: StyleEditorPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitStyleEditorPromptComponent, req, '760px');
  }

  /**
   * Open the raw JSON editor.
   * @param req - The JSON editor request.
   * @returns `{json}` or `undefined` on cancel.
   */
  public promptJsonEditor(req: JsonEditorPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitJsonEditorPromptComponent, req, '560px');
  }

  /**
   * Open the citation create/edit dialog.
   * @param req - The citation request.
   * @returns The entered citation fields or `undefined` on cancel.
   */
  public promptCitation(req: CitationPromptRequest): Promise<unknown> {
    return this.openPrompt(
      LicitCitationPromptComponent,
      req,
      '75vw',
      'min(1000px, calc(100vw - 32px))'
    );
  }

  /**
   * Open the citation source search dialog.
   * @param req - The citation search request.
   * @returns The chosen source or `undefined` on cancel.
   */
  public promptCitationSearch(
    req: CitationSearchPromptRequest
  ): Promise<unknown> {
    return this.openPrompt(
      LicitCitationSearchPromptComponent,
      { req },
      '480px'
    );
  }

  /**
   * Open the info-icon create/edit dialog.
   * @param req - The info-icon request.
   * @returns `{name, description, mode}` or `undefined` on cancel.
   */
  public promptInfoIcon(req: InfoIconPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitInfoIconPromptComponent, req, '520px');
  }

  /**
   * Open the table style preset picker.
   * @param req - The table style request.
   * @returns The chosen preset or `undefined` on cancel.
   */
  public promptTableStyle(req: TableStylePromptRequest): Promise<unknown> {
    return this.openPrompt(LicitTableStylePromptComponent, req, '560px');
  }

  /**
   * Open a modal alert.
   * @param req - The alert request.
   * @returns `true` when acknowledged.
   */
  public promptAlert(req: AlertPromptRequest): Promise<unknown> {
    return this.openPrompt(LicitAlertPromptComponent, req);
  }

  /** Destroy every mounted anchored surface (call on editor teardown). */
  public destroyAllSurfaces(): void {
    [...this.surfaces].forEach((surface) => surface.destroy());
    this.surfaces.clear();
  }

  // ------------------------------------------------------------------
  // Internals
  // ------------------------------------------------------------------

  /**
   * Mount a component as a `position: fixed` surface on `document.body`,
   * positioned next to the anchor or at `contextPos`, and wire dismissal on
   * outside pointerdown / Escape.
   * @param component - The component type to mount.
   * @param inputs - Inputs passed to `ComponentRef.setInput`.
   * @param options - Anchoring options plus an optional `onDismiss` hook
   * invoked when the user dismisses the surface (outside click / Escape)
   * before the surface tears down.
   * @returns The mounted surface.
   */
  private mountAnchored<T>(
    component: Type<T>,
    inputs: Record<string, unknown>,
    options: AnchorOptions & { onDismiss?: () => void }
  ): AnchoredSurface<T> {
    const hostEl = document.createElement('div');
    hostEl.style.position = 'fixed';
    hostEl.style.zIndex = String(SURFACE_Z_INDEX);
    document.body.appendChild(hostEl);

    const ref = this.components.createComponent(component, hostEl, inputs);
    ref.changeDetectorRef.detectChanges();
    this.positionSurface(hostEl, options);

    let destroyed = false;
    const onPointerDown = (event: Event): void => {
      if (event.target instanceof Node && !hostEl.contains(event.target)) {
        options.onDismiss?.();
        surface.destroy();
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        options.onDismiss?.();
        surface.destroy();
      }
    };
    const teardown = (): void => {
      if (destroyed) {
        return;
      }
      destroyed = true;
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      ref.destroy();
      hostEl.remove();
      this.surfaces.delete(surface);
    };

    const surface: AnchoredSurface<T> = { ref, hostEl, destroy: teardown };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    this.surfaces.add(surface);
    return surface;
  }

  /**
   * Build a {@link UiHandle} for a mounted surface: `close()` tears down and
   * runs the feature's `onClose` once; `destroy()` tears down silently.
   * @param surface - The mounted surface.
   * @param subscriptions - Output subscriptions torn down with the surface.
   * @param onClose - Feature callback invoked once on `close()`.
   * @returns The surface handle.
   */
  private surfaceHandle(
    surface: AnchoredSurface,
    subscriptions: OutputRefSubscription[],
    onClose: () => void
  ): UiHandle {
    const teardown = surface.destroy;
    let closed = false;
    const finish = (notify: boolean): void => {
      if (closed) {
        return;
      }
      closed = true;
      subscriptions.forEach((sub) => sub.unsubscribe());
      teardown();
      if (notify) {
        onClose();
      }
    };
    const handle: UiHandle = {
      update: (props: unknown) => this.updateInputs(surface.ref, props),
      close: () => finish(true),
      destroy: () => finish(false),
    };
    // Surface-level dismissal (outside click / Escape) is a full close.
    surface.destroy = () => handle.close();
    return handle;
  }

  /**
   * Mount the shared context-menu component and wire item semantics: an
   * activated item closes the menu then invokes `item.onClick`.
   * @param req - Menu request fields (items/onClose plus anchoring).
   * @param options - Extra component inputs.
   * @returns The surface handle and host element.
   */
  private openAnchoredMenu(
    req: AnchorOptions & { items: UiMenuItem[]; onClose: () => void },
    options: {
      activeId?: string;
      ariaLabel?: string;
      searchable?: boolean;
      filterPlaceholder?: string;
    } = {}
  ): MountedMenu {
    const surface = this.mountAnchored(
      LicitContextMenuComponent,
      {
        items: req.items,
        activeId: options.activeId,
        ariaLabel: options.ariaLabel,
        searchable: options.searchable,
        filterPlaceholder: options.filterPlaceholder,
      },
      req
    );
    const instance = surface.ref.instance;
    const subscriptions: OutputRefSubscription[] = [];
    const handle = this.surfaceHandle(surface, subscriptions, () =>
      req.onClose()
    );
    subscriptions.push(
      instance.itemSelected.subscribe((item) => {
        handle.close();
        item.onClick?.();
      }),
      instance.secondaryAction.subscribe((event) =>
        event.item.onSecondaryAction?.(event.anchor)
      )
    );
    return { handle, hostEl: surface.hostEl };
  }

  /**
   * Invoke `onMouseOut` and close the surface when the pointer leaves it.
   * @param hostEl - The surface wrapper element.
   * @param onMouseOut - Optional feature callback.
   * @param handle - The surface handle to close.
   */
  private bindMouseOut(
    hostEl: HTMLElement,
    onMouseOut: (() => void) | undefined,
    handle: UiHandle
  ): void {
    hostEl.addEventListener('mouseleave', () => {
      onMouseOut?.();
      handle.close();
    });
  }

  /**
   * Forward `update(props)` calls to component inputs when `props` is a
   * record.
   * @param ref - The component to update.
   * @param props - The replacement props.
   */
  private updateInputs<T>(ref: ComponentRef<T>, props: unknown): void {
    if (typeof props !== 'object' || props === null) {
      return;
    }
    this.components.setInputs(ref, props as Record<string, unknown>);
    ref.changeDetectorRef.detectChanges();
  }

  /**
   * Position a mounted surface beside its anchor or at `contextPos`,
   * clamping to the viewport.
   * @param hostEl - The surface wrapper element.
   * @param options - Anchoring options.
   */
  private positionSurface(hostEl: HTMLElement, options: AnchorOptions): void {
    const rect = hostEl.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    let x: number;
    let y: number;
    const anchorRect = options.anchor?.getBoundingClientRect();
    if (anchorRect) {
      x = anchorRect.left;
      const below = anchorRect.bottom + 2;
      const above = anchorRect.top - rect.height - 2;
      if (options.preferAbove) {
        y = above >= VIEWPORT_MARGIN ? above : below;
      } else {
        y =
          below + rect.height <= vh - VIEWPORT_MARGIN
            ? below
            : Math.max(VIEWPORT_MARGIN, above);
      }
    } else {
      const pos = options.contextPos ?? { x: 0, y: 0 };
      x = pos.x;
      y =
        pos.y + rect.height <= vh - VIEWPORT_MARGIN
          ? pos.y
          : Math.max(VIEWPORT_MARGIN, pos.y - rect.height);
    }
    if (x + rect.width > vw - VIEWPORT_MARGIN) {
      x = Math.max(VIEWPORT_MARGIN, vw - rect.width - VIEWPORT_MARGIN);
    }
    hostEl.style.left = `${Math.round(x)}px`;
    hostEl.style.top = `${Math.round(y)}px`;
  }

  /**
   * Open a MatDialog prompt and resolve its result.
   * @param component - The dialog component.
   * @param data - `MAT_DIALOG_DATA`.
   * @param width - Optional dialog width.
   * @param maxWidth - Optional dialog max-width.
   * @param position - Optional overlay position override.
   * @returns The dialog result.
   */
  private openPrompt<C, R>(
    component: Type<C>,
    data: unknown,
    width?: string,
    maxWidth = 'calc(100vw - 32px)',
    position?: { top?: string; left?: string }
  ): Promise<R | undefined> {
    const ref: MatDialogRef<C, R | undefined> = this.dialog.open(component, {
      data,
      ...(width ? { width } : {}),
      maxWidth,
      autoFocus: false,
      restoreFocus: false,
      ...(position ? { position } : {}),
    });
    return firstValueFrom(ref.afterClosed());
  }

  /**
   * Convert a picked file into an `ImageLike`-shaped value backed by a data
   * URL (fallback when the runtime cannot upload).
   * @param file - The picked file.
   * @returns A promise of `{src, alt}`.
   */
  private fileToImageLike(
    file: File
  ): Promise<{ src: string; alt: string }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('error', () =>
        reject(new Error('Failed to read file'))
      );
      reader.addEventListener('load', () => {
        if (typeof reader.result === 'string') {
          resolve({ src: reader.result, alt: file.name });
        } else {
          reject(new Error('Failed to read file'));
        }
      });
      reader.readAsDataURL(file);
    });
  }
}
