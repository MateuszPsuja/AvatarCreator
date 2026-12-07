import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SvgAvatarComponent } from './svg-avatar.component';
import { AvatarAnimationService } from '../../services/avatar-animation.service';
import type { AvatarConfig } from '../../geometry';
import { MOUTH_SHAPES } from '../../geometry';

describe('SvgAvatarComponent', () => {
  let component: SvgAvatarComponent;
  let fixture: ComponentFixture<SvgAvatarComponent>;

  const mockConfig: AvatarConfig = {
    id: 'test-1',
    name: 'Test',
    gender: 'man',
    skinTone: 'medium',
    haircut: 'short',
    hairColor: 'brown',
    eyeColor: 'brown',
    mustache: 'none',
    beard: 'none',
    eyeStyle: 'round',
    glasses: 'none',
    profession: 'none',
  };

  /**
   * Inputs are signals, so they are set through the component ref rather than
   * assigned to a field. This is the API the parent template actually uses.
   */
  const setInput = (name: string, value: unknown) =>
    fixture.componentRef.setInput(name, value);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SvgAvatarComponent],
      providers: [AvatarAnimationService],
    }).compileComponents();

    fixture = TestBed.createComponent(SvgAvatarComponent);
    component = fixture.componentInstance;
    setInput('config', mockConfig);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render an SVG element', () => {
    const svg = fixture.nativeElement.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('viewBox')).toBe('0 0 200 200');
  });

  it('should apply CSS variables as inline style', () => {
    const svg = fixture.nativeElement.querySelector('svg');
    const style = svg.getAttribute('style') || '';
    expect(style).toContain('--skin-base');
    expect(style).toContain('--hair-color');
    expect(style).toContain('--eye-color');
  });

  it('should render all 14 layers', () => {
    const el = fixture.nativeElement;
    expect(el.querySelector('.layer-body')).toBeTruthy();
    expect(el.querySelector('.layer-neck')).toBeTruthy();
    expect(el.querySelector('.layer-ears')).toBeTruthy();
    expect(el.querySelector('.layer-hair-back')).toBeTruthy();
    expect(el.querySelector('.layer-head')).toBeTruthy();
    expect(el.querySelector('.layer-face')).toBeTruthy();
    expect(el.querySelector('.layer-eyes')).toBeTruthy();
    expect(el.querySelector('.layer-eyelids')).toBeTruthy();
    expect(el.querySelector('.layer-brows')).toBeTruthy();
    expect(el.querySelector('.layer-nose')).toBeTruthy();
    expect(el.querySelector('.layer-mouth')).toBeTruthy();
    expect(el.querySelector('.layer-mustache')).toBeTruthy();
    expect(el.querySelector('.layer-beard')).toBeTruthy();
    expect(el.querySelector('.layer-glasses')).toBeTruthy();
    expect(el.querySelector('.layer-hair-front')).toBeTruthy();
    expect(el.querySelector('.layer-accessory')).toBeTruthy();
  });

  it('should add animate-idle class when animations enabled', () => {
    setInput('animationsEnabled', true);
    fixture.detectChanges();
    const head = fixture.nativeElement.querySelector('.layer-head');
    expect(head.classList.contains('animate-idle')).toBeTrue();
  });

  it('should not add animate-idle class when animations disabled', () => {
    setInput('animationsEnabled', false);
    fixture.detectChanges();
    const head = fixture.nativeElement.querySelector('.layer-head');
    expect(head.classList.contains('animate-idle')).toBeFalse();
  });

  it('should update mouth when viseme changes', () => {
    const mouth1 = component.mouthPath();
    setInput('viseme', 1);
    fixture.detectChanges();
    expect(mouth1).not.toBe(component.mouthPath());
  });

  it('should have stroke-width 2.5 on mouth', () => {
    const mouth = fixture.nativeElement.querySelector('.layer-mouth');
    expect(mouth.getAttribute('stroke-width')).toBe('2.5');
  });

  it('re-renders when the config changes', () => {
    // These are signal inputs, so the derived computeds cannot go stale. The
    // bug this guards was a computed reading a plain @Input, which froze the
    // avatar on its first render and made every picker do nothing.
    const before = fixture.nativeElement.querySelector('.avatar-svg').innerHTML;
    expect(before).not.toContain('clip-path="url(#helmet-clip)"');

    setInput('config', { ...mockConfig, profession: 'astronaut' });
    fixture.detectChanges();

    const after = fixture.nativeElement.querySelector('.avatar-svg').innerHTML;
    expect(after).toContain('clip-path="url(#helmet-clip)"');
  });

  it('re-renders when only the profession changes', () => {
    setInput('config', { ...mockConfig, profession: 'engineer' });
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.avatar-svg');
    expect(el.innerHTML).toContain('url(#hat-clip)');
  });

  it('re-renders the palette when the skin tone changes', () => {
    const before = fixture.nativeElement
      .querySelector('svg')
      .getAttribute('style')!;
    setInput('config', { ...mockConfig, skinTone: 'deep' });
    fixture.detectChanges();
    const after = fixture.nativeElement.querySelector('svg').getAttribute('style')!;
    expect(after).not.toBe(before);
    expect(after).toContain('#4A2912');
  });

  it('moves the mouth when the viseme changes', () => {
    const mouth = () =>
      fixture.nativeElement.querySelector('.layer-mouth').getAttribute('d');

    const before = mouth();
    setInput('viseme', 1);
    fixture.detectChanges();

    expect(mouth()).not.toBe(before);
    expect(mouth()).toBe(MOUTH_SHAPES[1]);
  });

  it('keeps the mouth path in step with the viseme', () => {
    setInput('viseme', 4);
    fixture.detectChanges();
    expect(component.mouthPath()).toBe(MOUTH_SHAPES[4]);
  });

  it('applies the palette to the root svg, not a function object', () => {
    // Regression: cssVarsStyle was changed from a getter to a computed but the
    // template still bound `[style]="cssVarsStyle"`, which passes the function
    // itself. No style attribute was written, every var(--skin-base) was
    // invalid, and the whole avatar rendered black.
    const svg = fixture.nativeElement.querySelector('svg');
    const style = svg.getAttribute('style') || '';
    expect(style).toContain('--skin-base');
    expect(style).toContain('--hair-color');
    expect(style).toContain('--eye-color');
    expect(style).toContain('--skin-shadow');
    expect(style).not.toContain('=>');
    expect(style).not.toContain('function');
  });

  it('exposes the shape helpers as signals that follow the config', () => {
    expect(component.isAstronaut()).toBeFalse();
    setInput('config', { ...mockConfig, profession: 'astronaut' });
    expect(component.isAstronaut()).toBeTrue();
    expect(component.helmetClipUrl()).toBe('url(#helmet-clip)');
  });

  it('must not transform the facial hair', () => {
    // The stylesheet sets `transform-box: fill-box` on every child. A CSS or
    // SVG transform on these layers would resolve against their bounding box
    // instead of the view-box and throw the beard up over the eyes, so the
    // rescale is baked into the path data and no transform may reappear here.
    const markup = fixture.nativeElement.innerHTML;
    expect(markup).not.toMatch(/class="layer-mustache"[^>]*transform=/);
    expect(markup).not.toMatch(/class="layer-beard"[^>]*transform=/);
    expect(fixture.nativeElement.querySelector('.layer-mustache').getAttribute('transform')).toBeNull();
    expect(fixture.nativeElement.querySelector('.layer-beard').getAttribute('transform')).toBeNull();
  });

  it('pivots the head idle motion in view-box coordinates', () => {
    // The head pivot is a canvas coordinate (the neck), so the head has to opt
    // back out of the fill-box default or the idle rotation swings it around
    // its own bounding box instead.
    const head = fixture.nativeElement.querySelector('.layer-head');
    const styles = getComputedStyle(head);
    expect(styles.transformBox).toBe('view-box');
    expect(styles.transformOrigin).toBe('100px 150px');
  });

  it('must not use emulated encapsulation', () => {
    // The avatar markup arrives via [innerHTML], so emulated encapsulation
    // would scope every selector to a content attribute those nodes do not
    // have. The styles would silently stop applying and the skin-coloured
    // eyelids would render at full size, covering the eyes.
    const definition = (SvgAvatarComponent as unknown as { ɵcmp: { encapsulation: number } }).ɵcmp;
    // ViewEncapsulation: Emulated = 0, None = 2, ShadowDom = 3.
    expect(definition.encapsulation).toBe(2);
  });

  it('hides the eyelids by default so the eyes stay visible', () => {
    // Guards the real symptom: with the eyelid rule not applied, the 22x22
    // skin-coloured rects paint over the eyes.
    const eyelid = fixture.nativeElement.querySelector('.eyelid-left');
    expect(eyelid).toBeTruthy();
    const styles = getComputedStyle(eyelid);
    expect(styles.transform).toContain('matrix(1, 0, 0, 0');
  });
});
