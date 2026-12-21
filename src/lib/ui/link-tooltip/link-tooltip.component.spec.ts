/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { LicitLinkTooltipComponent } from './link-tooltip.component';

describe('LicitLinkTooltipComponent', () => {
  let fixture: ComponentFixture<LicitLinkTooltipComponent>;
  let component: LicitLinkTooltipComponent;

  /**
   * Create the tooltip component with the given href.
   * @param href - The link target to display.
   * @param maxDisplayLength - Optional display-length cap.
   */
  function create(href: string, maxDisplayLength?: number): void {
    fixture = TestBed.createComponent(LicitLinkTooltipComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('href', href);
    if (maxDisplayLength !== undefined) {
      fixture.componentRef.setInput('maxDisplayLength', maxDisplayLength);
    }
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LicitLinkTooltipComponent],
    }).compileComponents();
  });

  it('should create and render the href', () => {
    create('https://example.com');
    const anchor: HTMLAnchorElement =
      fixture.nativeElement.querySelector('a');
    expect(anchor.href).toBe('https://example.com/');
    expect(anchor.textContent).toBe('https://example.com');
  });

  it('should truncate the displayed href beyond maxDisplayLength', () => {
    create('https://example.com/a/very/long/path', 10);
    const anchor: HTMLAnchorElement =
      fixture.nativeElement.querySelector('a');
    expect(anchor.textContent).toBe('https://ex…');
  });

  it('should emit openLink and prevent navigation when the anchor is clicked', () => {
    create('https://example.com');
    let emitted = 0;
    component.openLink.subscribe(() => emitted++);
    const anchor: HTMLAnchorElement =
      fixture.nativeElement.querySelector('a');
    const event = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    });
    anchor.dispatchEvent(event);
    expect(emitted).toBe(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('should emit openLink from the Open button', () => {
    create('https://example.com');
    let emitted = 0;
    component.openLink.subscribe(() => emitted++);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[title="Open link"]'
    );
    button.click();
    expect(emitted).toBe(1);
  });

  it('should emit editLink from the Edit button', () => {
    create('https://example.com');
    let emitted = 0;
    component.editLink.subscribe(() => emitted++);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[title="Edit link"]'
    );
    button.click();
    expect(emitted).toBe(1);
  });

  it('should emit removeLink from the Remove button', () => {
    create('https://example.com');
    let emitted = 0;
    component.removeLink.subscribe(() => emitted++);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[title="Remove link"]'
    );
    button.click();
    expect(emitted).toBe(1);
  });

  it('should emit cancelTooltip from the dismiss button', () => {
    create('https://example.com');
    let emitted = 0;
    component.cancelTooltip.subscribe(() => emitted++);
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Dismiss"]'
    );
    button.click();
    expect(emitted).toBe(1);
  });
});
