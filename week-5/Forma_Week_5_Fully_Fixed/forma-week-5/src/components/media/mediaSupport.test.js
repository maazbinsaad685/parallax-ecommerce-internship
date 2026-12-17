import { describe, expect, it } from 'vitest';
import { adjustView, defaultView, hasModel } from './mediaSupport.js';

describe('media controls', () => {
  it('enables models only for supported asset references', () => {
    expect(hasModel({ model3d: '/models/ball.gltf' })).toBe(true);
    expect(hasModel({ model3d: '/models/ball.glb' })).toBe(true);
    expect(hasModel({ image: '/ball.webp' })).toBe(false);
    expect(hasModel({ model3d: '/ball.png' })).toBe(false);
  });
  it('rotates and zooms without mutating reset defaults', () => {
    expect(adjustView(defaultView, 'ArrowLeft').azimuth).toBeLessThan(
      defaultView.azimuth,
    );
    expect(adjustView(defaultView, 'ArrowUp').polar).toBeLessThan(defaultView.polar);
    expect(adjustView(defaultView, '+').distance).toBeLessThan(defaultView.distance);
    expect(adjustView(defaultView, '-').distance).toBeGreaterThan(defaultView.distance);
    expect(defaultView).toEqual({ azimuth: 0.6, polar: 1.2, distance: 4 });
  });
  it('clamps zoom and polar rotation', () => {
    expect(adjustView({ ...defaultView, distance: 2.5 }, '+').distance).toBe(2.5);
    expect(adjustView({ ...defaultView, distance: 7 }, '-').distance).toBe(7);
    expect(adjustView({ ...defaultView, polar: 0.2 }, 'ArrowUp').polar).toBe(0.2);
  });
});
