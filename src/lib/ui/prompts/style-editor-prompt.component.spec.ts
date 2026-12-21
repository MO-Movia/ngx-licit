/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LicitStyleEditorPromptComponent } from './style-editor-prompt.component';
import type { StyleEditorPromptRequest } from '../ui-host.types';

describe('LicitStyleEditorPromptComponent', () => {
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  /**
   * Create the prompt with the given dialog data.
   * @param data - The style editor request supplied as MAT_DIALOG_DATA.
   * @returns The component fixture.
   */
  async function create(
    data: StyleEditorPromptRequest
  ): Promise<ComponentFixture<LicitStyleEditorPromptComponent>> {
    dialogRef = { close: vi.fn() };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [LicitStyleEditorPromptComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LicitStyleEditorPromptComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('should create in create mode with empty fields', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
    expect(component['styleName']).toBe('');
    expect(component['description']).toBe('');
    const title = fixture.nativeElement.querySelector('h2');
    expect(title.textContent).toContain('Create Style');
  });

  it('should show the edit title in edit mode', async () => {
    const fixture = await create({ mode: 'edit' });
    const title = fixture.nativeElement.querySelector('h2');
    expect(title.textContent).toContain('Edit Style');
  });

  it('should seed fields from a style object', async () => {
    const fixture = await create({
      mode: 'edit',
      style: {
        styleName: 'Inner name',
        description: 'desc',
        styles: { strong: true, color: '#ff0000' },
      },
    });
    const component = fixture.componentInstance;
    expect(component['styleName']).toBe('Inner name');
    expect(component['description']).toBe('desc');
    expect(component['attrs']).toMatchObject({
      strong: true,
      color: '#ff0000',
    });
  });

  it('should prefer the embedded styleName over the request one', async () => {
    const fixture = await create({
      styleName: 'Outer name',
      style: { styleName: 'Inner name' },
    });
    expect(fixture.componentInstance['styleName']).toBe('Inner name');
  });

  it('should merge the request styles into the embedded style attrs', async () => {
    const fixture = await create({
      style: { styleName: 'S', styles: { strong: true } },
      styles: { em: true },
    });
    expect(fixture.componentInstance['attrs']).toMatchObject({
      strong: true,
      em: true,
    });
  });

  it('should ignore non-record style data', async () => {
    const fixture = await create({ style: 'not a record' });
    expect(fixture.componentInstance['styleName']).toBe('');
  });

  it('should apply legacy create-mode defaults', async () => {
    const fixture = await create({});
    expect(fixture.componentInstance['attrs']).toMatchObject({
      align: 'left',
      fontName: 'Arial',
      fontSize: '11',
      numberingStyle: 'decimal',
      nextLineStyleName: 'Normal',
      boldNumbering: true,
      boldSentence: true,
    });
  });

  it('should detect the reserved Normal style name', async () => {
    const fixture = await create({ styleName: 'Normal' });
    expect(fixture.componentInstance['isNormal']).toBe(true);
  });

  /**
   * Type a value into a rendered input and fire its input event.
   * @param fixture - The component fixture.
   * @param id - The input element id.
   * @param value - The value to enter.
   */
  function typeIn(
    fixture: ComponentFixture<LicitStyleEditorPromptComponent>,
    id: string,
    value: string
  ): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      `#${id}`
    );
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  /**
   * Select an option on a rendered <select> and fire its change event.
   * @param fixture - The component fixture.
   * @param id - The select element id.
   * @param value - The option value to select.
   */
  function select(
    fixture: ComponentFixture<LicitStyleEditorPromptComponent>,
    id: string,
    value: string
  ): void {
    const el: HTMLSelectElement = fixture.nativeElement.querySelector(
      `#${id}`
    );
    el.value = value;
    el.dispatchEvent(new Event('change'));
  }

  /**
   * Click the mark button with the given title.
   * @param fixture - The component fixture.
   * @param title - The button title.
   */
  function clickMark(
    fixture: ComponentFixture<LicitStyleEditorPromptComponent>,
    title: string
  ): void {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      `button[title="${title}"]`
    );
    button.click();
  }

  /**
   * Set a checkbox or radio input and fire the change event Angular listens for.
   * @param input - The input to update.
   * @param checked - Whether it should be checked.
   */
  function changeChecked(input: HTMLInputElement, checked = true): void {
    input.checked = checked;
    input.dispatchEvent(new Event('change'));
  }

  /**
   * Set a text-like input and fire its input event.
   * @param input - The input to update.
   * @param value - The value to enter.
   */
  function changeInputValue(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  /**
   * Set a select and fire its change event.
   * @param input - The select to update.
   * @param value - The value to select.
   */
  function changeSelectValue(input: HTMLSelectElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('change'));
  }

  it('should bind the form controls to the legacy style attrs', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    typeIn(fixture, 'licit-style-name', 'My style');
    typeIn(fixture, 'licit-style-desc', 'desc');
    select(fixture, 'licit-style-font', 'Georgia');
    select(fixture, 'licit-style-size', '14');
    clickMark(fixture, 'Bold');
    clickMark(fixture, 'Italic');
    clickMark(fixture, 'Underline');
    clickMark(fixture, 'Align center');
    select(fixture, 'licit-style-line', '1.5');
    typeIn(fixture, 'licit-style-before', '4');
    typeIn(fixture, 'licit-style-after', '6');
    select(fixture, 'licit-style-indent', '2');

    expect(component['styleName']).toBe('My style');
    expect(component['description']).toBe('desc');
    expect(component['attrs']).toMatchObject({
      fontName: 'Georgia',
      fontSize: '14',
      strong: true,
      em: true,
      underline: true,
      align: 'center',
      lineHeight: '1.5',
      paragraphSpacingBefore: '4',
      paragraphSpacingAfter: '6',
      indent: '2',
    });
  });

  it('should bind the font color, bold-scope, and style-mode controls', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    const colorInputs: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('.licit-style__hidden-color');
    vi.spyOn(colorInputs[0], 'click').mockImplementation(() => undefined);
    vi.spyOn(colorInputs[1], 'click').mockImplementation(() => undefined);

    clickMark(fixture, 'Text color');
    clickMark(fixture, 'Highlight color');
    expect(colorInputs[0].click).toHaveBeenCalled();
    expect(colorInputs[1].click).toHaveBeenCalled();

    colorInputs[0].value = '#112233';
    colorInputs[0].dispatchEvent(new Event('change'));
    colorInputs[1].value = '#445566';
    colorInputs[1].dispatchEvent(new Event('change'));
    expect(component['attrs'].color).toBe('#112233');
    expect(component['attrs'].textHighlight).toBe('#445566');

    const boldPartial: HTMLInputElement = fixture.nativeElement.querySelector(
      '.licit-style__panel input[type="checkbox"]'
    );
    changeChecked(boldPartial);
    fixture.detectChanges();
    expect(component['attrs'].boldPartial).toBe(true);

    const scopes: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[name="licit-boldscope"]');
    changeChecked(scopes[0]);
    expect(component['attrs'].boldSentence).toBe(true);
    changeChecked(scopes[1]);
    expect(component['attrs'].boldSentence).toBe(false);

    const modes: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[name="licit-stylemode"]');
    changeChecked(modes[1]);
    expect(component['attrs'].toc).toBe(true);
    changeChecked(modes[3]);
    expect(component['attrs'].tof).toBe(true);
    changeChecked(modes[0]);
    expect(component['attrs']).toMatchObject({
      selectedStyleMode: 'none',
      toc: false,
      tot: false,
      tof: false,
    });
  });

  it('should toggle accordion sections through their buttons', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.licit-style__acc');
    const sections = ['font', 'paragraph', 'hierarchy', 'settings'];

    buttons.forEach((button, index) => {
      button.click();
      expect(component['sectionOpen'](sections[index])).toBe(false);
      button.click();
      expect(component['sectionOpen'](sections[index])).toBe(true);
    });
  });

  it('should bind hierarchy, numbering, bullet, and indent controls', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['attrs'] = {
      ...component['attrs'],
      styleLevel: 1,
      isList: false,
      tot: false,
      tof: false,
    };
    fixture.detectChanges();

    const hierarchyRadios: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[name="licit-hierarchy"]');
    changeChecked(hierarchyRadios[1]);
    expect(component['attrs']).toMatchObject({ isList: true, styleLevel: 1 });
    changeChecked(hierarchyRadios[0]);
    expect(component['attrs']).toMatchObject({
      isList: false,
      contNumber: false,
    });

    const formattingRadios: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[name="licit-formatting"]');
    changeChecked(formattingRadios[2]);
    expect(component['attrs']).toMatchObject({
      hasBullet: true,
      hasNumbering: false,
    });

    const formattingFieldset: HTMLElement =
      fixture.nativeElement.querySelector('fieldset');
    const bulletSelect = formattingFieldset.querySelector(
      'label select'
    ) as HTMLSelectElement;
    changeSelectValue(bulletSelect, '25CB');
    expect(component['attrs'].bulletLevel).toBe('25CB');

    changeChecked(formattingRadios[1]);
    expect(component['attrs']).toMatchObject({
      hasBullet: false,
      hasNumbering: true,
    });
    const numberingBoxes: NodeListOf<HTMLInputElement> =
      formattingFieldset.querySelectorAll('input[type="checkbox"]');
    changeChecked(numberingBoxes[0]);
    changeChecked(numberingBoxes[1]);
    expect(component['attrs'].hideNumbering).toBe(true);
    expect(component['attrs'].boldNumbering).toBe(true);

    const numberingSelect = formattingFieldset.querySelector(
      '.licit-style__sub select'
    ) as HTMLSelectElement;
    changeSelectValue(numberingSelect, 'upper-alpha-period');
    expect(component['attrs'].numberingStyle).toBe('upper-alpha-period');
    const prefixInput = formattingFieldset.querySelector(
      '.licit-style__sub input[type="text"]'
    ) as HTMLInputElement;
    changeInputValue(prefixInput, 'Section ');
    expect(component['attrs'].prefixValue).toBe('Section ');
    changeChecked(formattingRadios[0]);
    expect(component['attrs']).toMatchObject({
      hasBullet: false,
      hasNumbering: false,
      hideNumbering: false,
    });

    component['attrs'] = {
      ...component['attrs'],
      tot: true,
      tof: false,
      styleLevel: 2,
    };
    fixture.detectChanges();
    const fieldsets: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('fieldset');
    const contNumber = fieldsets[1].querySelector(
      'input[type="checkbox"]'
    ) as HTMLInputElement;
    changeChecked(contNumber);
    expect(component['attrs'].contNumber).toBe(true);

    component['attrs'] = {
      ...component['attrs'],
      tot: false,
      isList: false,
    };
    fixture.detectChanges();
    const indenting: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[name="licit-indenting"]');
    changeChecked(indenting[0]);
    expect(component['attrs'].isLevelbased).toBe(true);
    changeChecked(indenting[1]);
    expect(component['attrs'].isLevelbased).toBe(false);

    const hanging: HTMLInputElement = fixture.nativeElement.querySelector(
      '#licit-hanging-indent'
    );
    changeChecked(hanging);
    expect(component['attrs'].isHangingIndent).toBe(true);
    fixture.detectChanges();
    const panels: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('.licit-style__panel');
    const textInputs: NodeListOf<HTMLInputElement> =
      panels[2].querySelectorAll('input[type="text"]');
    const indentPosition = textInputs[textInputs.length - 1];
    changeInputValue(indentPosition, '0.5');
    expect(component['attrs'].indentPosition).toBe('0.5');
    changeChecked(hanging, false);
    expect(component['attrs']).toMatchObject({
      isHangingIndent: false,
      indentPosition: '',
    });
  });

  it('should bind next-line radios and the other-style select', async () => {
    const fixture = await create({
      styleName: 'Current',
      styles: [{ styleName: 'Other' }],
    });
    const component = fixture.componentInstance;
    await fixture.whenStable();
    const radios: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[name="licit-nextline"]');

    changeChecked(radios[0]);
    expect(component['attrs'].nextLineStyleName).toBe('Current');
    changeChecked(radios[1]);
    expect(component['attrs'].nextLineStyleName).toBe('Normal');
    changeChecked(radios[2]);
    expect(component['otherStyleSelected']).toBe(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const panels: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('.licit-style__panel');
    const nextStyle = panels[3].querySelector('select') as HTMLSelectElement;
    changeSelectValue(nextStyle, 'Other');
    expect(component['attrs'].nextLineStyleName).toBe('Other');
  });

  it('should load a custom style through the edit-mode picker', async () => {
    const fixture = await create({
      mode: 'edit',
      styles: [
        {
          styleName: 'Picked',
          styles: { strong: true, color: '#123456' },
          description: 'picked description',
        },
      ],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const picker: HTMLSelectElement = fixture.nativeElement.querySelector(
      'select[aria-label="Select a style to edit"]'
    );

    changeSelectValue(picker, 'Picked');

    expect(fixture.componentInstance['styleName']).toBe('Picked');
    expect(fixture.componentInstance['description']).toBe(
      'picked description'
    );
    expect(fixture.componentInstance['attrs']).toMatchObject({
      strong: true,
      color: '#123456',
    });
  });

  it('should expand and collapse accordion sections', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    expect(component['sectionOpen']('font')).toBe(true);
    component['toggleSection']('font');
    expect(component['sectionOpen']('font')).toBe(false);
    component['toggleSection']('font');
    expect(component['sectionOpen']('font')).toBe(true);
  });

  it('should toggle the style-mode radios with legacy side-effects', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['onStyleModeChange']('tot');
    expect(component['attrs']).toMatchObject({
      selectedStyleMode: 'tot',
      tot: true,
      tof: false,
      hasNumbering: true,
      styleLevel: 2,
      prefixValue: 'TABLE ',
      nextLineStyleName: 'Normal',
    });
    component['onStyleModeChange']('none');
    expect(component['attrs']).toMatchObject({
      selectedStyleMode: 'none',
      tot: false,
      hasNumbering: false,
      styleLevel: 0,
      prefixValue: '',
    });
  });

  it('should select numbering and clear bullet via the formatting radio', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['attrs'] = { styleLevel: 1, hasBullet: true };
    component['onFormattingChange']('numbering');
    expect(component['attrs']).toMatchObject({
      hasNumbering: true,
      hasBullet: false,
      numberingStyle: 'decimal',
    });
    component['onFormattingChange']('none');
    expect(component['attrs']).toMatchObject({
      hasNumbering: false,
      hasBullet: false,
      boldNumbering: false,
    });
  });

  it('should reset numbering state when the level is set to None', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['attrs'] = {
      hasNumbering: true,
      hasBullet: true,
      contNumber: true,
      styleLevel: 3,
    };
    const el: HTMLSelectElement = fixture.nativeElement.querySelector(
      '#licit-style-level'
    );
    el.value = 'None';
    el.dispatchEvent(new Event('change'));
    expect(component['attrs']).toMatchObject({
      styleLevel: 0,
      contNumber: false,
      hasNumbering: false,
      hasBullet: false,
    });
  });

  it('should expose a numbering prefix in the preview', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['attrs'] = {
      styleLevel: 1,
      hasNumbering: true,
      numberingStyle: 'decimal',
    };
    expect(component['previewPrefix']?.text).toBe('1. ');
    component['attrs'] = { styleLevel: 2, hasBullet: true };
    expect(component['previewPrefix']?.text).toContain('●');
  });

  it('should split the preview text for bold-partial', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['attrs'] = { boldPartial: true, boldSentence: false };
    expect(component['previewLead']).toBe('Sample');
    component['attrs'] = { boldPartial: true, boldSentence: true };
    expect(component['previewLead']).toContain('.');
    component['attrs'] = {};
    expect(component['previewLead']).toBeUndefined();
  });

  it('should load custom styles from the synchronous request', async () => {
    const fixture = await create({
      mode: 'edit',
      styles: [
        { styleName: 'A', styles: { strong: true } },
        { styleName: 'B' },
      ],
    });
    const component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component['customStyles']()).toEqual([
      { styleName: 'A', styles: { strong: true }, description: undefined },
      { styleName: 'B', styles: undefined, description: undefined },
    ]);
  });

  it('should flag a duplicate style name in create mode', async () => {
    const fixture = await create({
      styles: [{ styleName: 'Taken' }],
    });
    const component = fixture.componentInstance;
    await fixture.whenStable();
    component['styleName'] = 'Taken';
    expect(component['nameExists']()).toBe(true);
  });

  it('should set next-line attrs from the radio choices', async () => {
    const fixture = await create({ styleName: 'S' });
    const component = fixture.componentInstance;
    component['onNextLineStyle']('continue');
    expect(component['attrs'].nextLineStyleName).toBe('S');
    component['onNextLineStyle']('none');
    expect(component['attrs'].nextLineStyleName).toBe('Normal');
    expect(component['otherStyleSelected']).toBe(false);
  });

  it('should build every supported numbering prefix format', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    const cases: [string, string][] = [
      ['decimal', 'P 1. '],
      ['decimal-period', 'P 1. '],
      ['decimal-parenthesis', 'P 1) '],
      ['decimal-bracket', 'P (1) '],
      ['upper-alpha-period', 'P A. '],
      ['upper-alpha-parenthesis', 'P A) '],
      ['upper-alpha-bracket', 'P (A) '],
      ['lower-alpha-parenthesis', 'P a) '],
      ['lower-alpha-bracket', 'P (a) '],
      ['lower-alpha', 'P a. '],
      ['lower-roman', 'P i. '],
      ['unknown-format', 'P 1. '],
    ];

    for (const [numberingStyle, expected] of cases) {
      component['attrs'] = {
        styleLevel: 1,
        hasNumbering: true,
        prefixValue: 'P ',
        numberingStyle,
      };
      expect(component['previewPrefix']?.text).toBe(expected);
    }
  });

  it('should normalize colors for the native color inputs', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;

    expect(component['toHex'](undefined)).toBe('#000000');
    expect(component['toHex']('#abcdef')).toBe('#abcdef');
    expect(component['toHex']('rgb(255, 0, 16)')).toBe('#ff0010');
    expect(component['toHex']('rgba(1, 2, 3, 0.5)')).toBe('#010203');
    expect(component['toHex']('not-a-color')).toBe('#000000');
  });

  it('should derive the preview remainder for sentence and word bolding', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;

    component['attrs'] = { boldPartial: true, boldSentence: true };
    expect(component['previewRest'].startsWith('\nSample Text')).toBe(true);
    component['attrs'] = { boldPartial: true, boldSentence: false };
    expect(component['previewRest'].startsWith(' Text')).toBe(true);
    component['attrs'] = {};
    expect(component['previewRest']).toContain('Sample Text');
  });

  it('should derive style mode and hierarchy radio state from attrs', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;

    component['attrs'] = { toc: true };
    expect(component['styleMode']).toBe('toc');
    component['attrs'] = { tot: true };
    expect(component['styleMode']).toBe('tot');
    component['attrs'] = { tof: true };
    expect(component['styleMode']).toBe('tof');
    component['attrs'] = {};
    expect(component['styleMode']).toBe('none');

    component['attrs'] = { hasNumbering: true, isList: false };
    expect(component['userDefinedSelected']).toBe(true);
    expect(component['listStyleSelected']).toBe(false);
    component['attrs'] = { hasNumbering: true, isList: true };
    expect(component['userDefinedSelected']).toBe(false);
    expect(component['listStyleSelected']).toBe(true);
  });

  it('should close with the edited style, dropping empty attrs', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['styleName'] = '  My style  ';
    component['description'] = 'd';
    component['attrs'] = {
      strong: true,
      em: false,
      color: '',
      fontSize: '12',
      paragraphSpacingBefore: '4',
    };
    component['apply']();
    expect(dialogRef.close).toHaveBeenCalledWith({
      styleName: 'My style',
      mode: 'create',
      description: 'd',
      styles: {
        strong: true,
        fontSize: '12',
        paragraphSpacingBefore: '4',
      },
    });
  });

  it('should report edit mode in the result', async () => {
    const fixture = await create({ mode: 'edit' });
    const component = fixture.componentInstance;
    component['styleName'] = 'S';
    component['attrs'] = {};
    component['apply']();
    expect(dialogRef.close).toHaveBeenCalledWith({
      styleName: 'S',
      mode: 'edit',
      description: '',
      styles: {},
    });
  });

  it('should apply through the Save button', async () => {
    const fixture = await create({});
    const component = fixture.componentInstance;
    component['attrs'] = {};
    typeIn(fixture, 'licit-style-name', 'Button style');
    fixture.detectChanges();
    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[mat-flat-button]'
    );
    saveButton.click();
    expect(dialogRef.close).toHaveBeenCalledWith({
      styleName: 'Button style',
      mode: 'create',
      description: '',
      styles: {},
    });
  });

  it('should disable Save until a style name is entered', async () => {
    const fixture = await create({});
    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[mat-flat-button]'
    );
    expect(saveButton.disabled).toBe(true);
    typeIn(fixture, 'licit-style-name', 'x');
    fixture.detectChanges();
    expect(saveButton.disabled).toBe(false);
  });

  it('should close without a result on cancel', async () => {
    const fixture = await create({});
    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button'
    );
    button.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });

  describe('styleOptions input', () => {
    it('should populate pickers from host-supplied options honoring exclusions', async () => {
      const fixture = await create({ mode: 'edit' });
      const component = fixture.componentInstance;
      fixture.componentRef.setInput('excludeStyleNames', ['Secret']);
      fixture.componentRef.setInput('styleOptions', [
        { styleName: 'Heading 1' },
        { styleName: 'Secret' },
        { styleName: 'Body' },
      ]);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component['customStyles']().map((s) => s.styleName)).toEqual([
        'Heading 1',
        'Body',
      ]);
    });

    it('should prefer styleOptions over request styles', async () => {
      dialogRef = { close: vi.fn() };
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [LicitStyleEditorPromptComponent],
        providers: [
          { provide: MAT_DIALOG_DATA, useValue: null },
          { provide: MatDialogRef, useValue: dialogRef },
        ],
      }).compileComponents();
      const fixture = TestBed.createComponent(
        LicitStyleEditorPromptComponent,
      );
      fixture.componentRef.setInput('request', {
        mode: 'edit',
        styles: [{ styleName: 'Request style' }],
      });
      fixture.componentRef.setInput('styleOptions', [
        { styleName: 'Inline' },
      ]);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(
        fixture.componentInstance['customStyles']().map(
          (s) => s.styleName,
        ),
      ).toEqual(['Inline']);
    });
  });
});
