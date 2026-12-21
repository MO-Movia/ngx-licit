/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { LicitNodeHandleComponent } from './node-handle.component';

describe('LicitNodeHandleComponent', () => {
  let fixture: ComponentFixture<LicitNodeHandleComponent>;
  let component: LicitNodeHandleComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LicitNodeHandleComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(LicitNodeHandleComponent);
    component = fixture.componentInstance;
  });

  it('should create and render the default glyph', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    const glyph = fixture.nativeElement.querySelector(
      '.licit-node-handle__glyph'
    );
    expect(glyph.textContent).toBe('☰');
  });

  it('should render the icon span when an icon is provided', () => {
    fixture.componentRef.setInput('icon', 'caretDown');
    fixture.detectChanges();
    const icon = fixture.nativeElement.querySelector(
      '.licit-node-handle__icon'
    );
    expect(icon.className).toContain('caretDown');
    expect(
      fixture.nativeElement.querySelector('.licit-node-handle__glyph')
    ).toBeNull();
  });

  it('should apply the label as aria-label and title', () => {
    fixture.componentRef.setInput('label', 'Block options');
    fixture.detectChanges();
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Block options');
    expect(button.title).toBe('Block options');
  });

  it('should emit activate with the host element on click', () => {
    fixture.detectChanges();
    const emitted: HTMLElement[] = [];
    component.activate.subscribe((el) => emitted.push(el));

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');
    button.click();

    expect(emitted).toEqual([fixture.nativeElement]);
  });
});
