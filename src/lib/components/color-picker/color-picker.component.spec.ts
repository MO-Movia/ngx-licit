/**
 * @license MIT
 * @copyright Copyright 2026 Modus Operandi Inc. All Rights Reserved.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MoColorPickerComponent } from './color-picker.component';

describe('MoColorPickerComponent', () => {
  let component: MoColorPickerComponent;
  let fixture: ComponentFixture<MoColorPickerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MoColorPickerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MoColorPickerComponent);
    component = fixture.componentInstance;
    localStorage.clear();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should add a new color to the beginning of the array if not already present', () => {
    component['recentColors'].set(['#FF0000', '#00FF00', '#0000FF']);
    component['emitSelectedColor']('#FFFF00');
    expect(component['recentColors']()).toEqual([
      '#FFFF00',
      '#FF0000',
      '#00FF00',
      '#0000FF',
    ]);
  });

  it('should ensure updatedColors does not exceed 9 colors', () => {
    component['recentColors'].set([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
    ]);

    component['emitSelectedColor']('11');

    expect(component['recentColors']().length).toBe(10);

    expect(component['recentColors']()).toEqual([
      '11',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ]);
  });

  it('should emit the selected color', () => {
    vi.spyOn(component.selectedColorChanged, 'emit');
    component['emitSelectedColor']('#FFFF00');
    expect(component.selectedColorChanged.emit).toHaveBeenCalledWith('#FFFF00');
  });

  describe('more colors', () => {
    it('should toggle the more-colors view', () => {
      expect(component['showMore']()).toBe(false);
      component['openMore']();
      expect(component['showMore']()).toBe(true);
      component['cancelMore']();
      expect(component['showMore']()).toBe(false);
    });

    it('should set the working color from a predefined swatch', () => {
      component['selectPredefined']('#ff0000');
      expect(component['parsedColor']().hex).toBe('#ff0000');
      expect(component['parsedColor']().rgb).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('should update the working color from the hex input', () => {
      const input = document.createElement('input');
      input.value = '00ff00';
      component['onHexChange']({ target: input } as unknown as Event);
      expect(component['parsedColor']().hex).toBe('#00ff00');
    });

    it('should ignore invalid hex input', () => {
      component['hsv'].set({ h: 0, s: 100, v: 100 });
      const input = document.createElement('input');
      input.value = 'not-a-color';
      component['onHexChange']({ target: input } as unknown as Event);
      expect(component['parsedColor']().hex).toBe('#ff0000');
    });

    it('should update a single RGB channel', () => {
      component['hsv'].set({ h: 0, s: 100, v: 100 });
      const input = document.createElement('input');
      input.value = '128';
      component['onRgbChange']('g', { target: input } as unknown as Event);
      expect(component['parsedColor']().rgb.g).toBe(128);
      expect(component['parsedColor']().rgb.r).toBe(255);
    });

    it('should derive hue from a click on the hue bar', () => {
      const el = document.createElement('div');
      vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
        width: 100,
        height: 12,
        left: 0,
        top: 0,
        right: 100,
        bottom: 12,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
      component['onHueChange']({
        clientX: 50,
        clientY: 0,
        currentTarget: el,
      } as unknown as MouseEvent);
      expect(component['hsv']().h).toBe(180);
    });

    it('should derive saturation and value from a click on the field', () => {
      const el = document.createElement('div');
      vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
        width: 100,
        height: 100,
        left: 0,
        top: 0,
        right: 100,
        bottom: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });
      component['onSaturationChange']({
        clientX: 50,
        clientY: 25,
        currentTarget: el,
      } as unknown as MouseEvent);
      expect(component['hsv']().s).toBe(50);
      expect(component['hsv']().v).toBe(75);
    });

    it('should emit and record the working color on OK', () => {
      vi.spyOn(component.selectedColorChanged, 'emit');
      component['selectPredefined']('#43a047');
      component['confirmMore']();
      expect(component.selectedColorChanged.emit).toHaveBeenCalledWith(
        '#43a047'
      );
      expect(component['recentColors']()).toContain('#43a047');
    });

    it('should expose the hue and saturation cursor coordinates', () => {
      component['hsv'].set({ h: 180, s: 50, v: 25 });
      expect(component['satCoords']()).toEqual([50, 75]);
      expect(component['hueCoord']()).toBe(50);
    });

    it('should nudge hue with the arrow keys and ignore other keys', () => {
      component['hsv'].set({ h: 100, s: 50, v: 50 });
      component['onHueKeydown'](new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      expect(component['hsv']().h).toBeCloseTo(96.4);
      component['onHueKeydown'](
        new KeyboardEvent('keydown', { key: 'ArrowRight' })
      );
      expect(component['hsv']().h).toBeCloseTo(100);

      const ignored = new KeyboardEvent('keydown', { key: 'Enter' });
      const preventDefault = vi.spyOn(ignored, 'preventDefault');
      component['onHueKeydown'](ignored);
      expect(component['hsv']().h).toBeCloseTo(100);
      expect(preventDefault).not.toHaveBeenCalled();
    });

    it('should nudge saturation and value with the arrow keys', () => {
      component['hsv'].set({ h: 100, s: 50, v: 50 });
      component['onSaturationKeydown'](
        new KeyboardEvent('keydown', { key: 'ArrowLeft' })
      );
      expect(component['hsv']()).toMatchObject({ s: 49, v: 50 });
      component['onSaturationKeydown'](
        new KeyboardEvent('keydown', { key: 'ArrowRight' })
      );
      expect(component['hsv']()).toMatchObject({ s: 50, v: 50 });
      component['onSaturationKeydown'](
        new KeyboardEvent('keydown', { key: 'ArrowUp' })
      );
      expect(component['hsv']()).toMatchObject({ s: 50, v: 51 });
      component['onSaturationKeydown'](
        new KeyboardEvent('keydown', { key: 'ArrowDown' })
      );
      expect(component['hsv']()).toMatchObject({ s: 50, v: 50 });

      const ignored = new KeyboardEvent('keydown', { key: 'Enter' });
      const preventDefault = vi.spyOn(ignored, 'preventDefault');
      component['onSaturationKeydown'](ignored);
      expect(component['hsv']()).toMatchObject({ s: 50, v: 50 });
      expect(preventDefault).not.toHaveBeenCalled();
    });

    it('should accept hex input that already starts with a hash', () => {
      const input = document.createElement('input');
      input.value = '#0000ff';
      component['onHexChange']({ target: input } as unknown as Event);
      expect(component['parsedColor']().hex).toBe('#0000ff');
    });

    it('should treat an empty RGB channel as zero', () => {
      component['hsv'].set({ h: 0, s: 100, v: 100 });
      const input = document.createElement('input');
      input.value = '';
      component['onRgbChange']('r', { target: input } as unknown as Event);
      expect(component['parsedColor']().rgb.r).toBe(0);
    });
  });

  describe('recent colors runtime', () => {
    it('should load recent colors from the runtime on init', async () => {
      const runtime = {
        getRecentColors: () =>
          Promise.resolve([
            { id: 1, color: '#111111' },
            { id: 3, color: '#333333' },
            { id: 2, color: '#222222' },
          ]),
      };
      fixture.componentRef.setInput('runtime', runtime);
      component.ngOnInit();
      await fixture.whenStable();
      expect(component['recentColors']()).toEqual([
        '#333333',
        '#222222',
        '#111111',
      ]);
    });

    it('should persist recents via the runtime when a color is picked', () => {
      const saveRecentColor = vi.fn(() => Promise.resolve([]));
      fixture.componentRef.setInput('runtime', { saveRecentColor });
      component['emitSelectedColor']('#445566');
      expect(saveRecentColor).toHaveBeenCalledWith([
        { id: 1, color: '#445566' },
      ]);
    });
  });
});
