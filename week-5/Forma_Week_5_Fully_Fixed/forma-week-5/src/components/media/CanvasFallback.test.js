// @vitest-environment jsdom
import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CanvasFallback } from './Product3DViewer';
import { moveView } from './viewerControls';
import { PerspectiveCamera, Spherical, Vector3 } from 'three';
import { defaultView } from './mediaSupport';

afterEach(cleanup);
it('does not treat mounted canvas fallback content as a WebGL failure', () => {
  const onError = vi.fn();
  const result = render(
    React.createElement(
      React.StrictMode,
      null,
      React.createElement(
        'canvas',
        null,
        React.createElement(CanvasFallback, { onError }),
      ),
    ),
  );
  expect(result.container.querySelector('canvas p')).toBeTruthy();
  expect(onError).not.toHaveBeenCalled();
  result.unmount();
  expect(onError).not.toHaveBeenCalled();
});
it('moves the actual camera for keyboard zoom and restores the default view', () => {
  const camera = new PerspectiveCamera();
  camera.position.set(2, 1, 4);
  const control = {
    object: camera,
    target: new Vector3(),
    update: vi.fn(),
    getAzimuthalAngle: () => 0.5,
    getPolarAngle: () => 1,
    getDistance: () => 5,
  };
  moveView(control, '+');
  expect(camera.position.length()).toBeCloseTo(4.25);
  moveView(control, 'ArrowRight');
  const spherical = new Spherical().setFromVector3(camera.position);
  expect(spherical.theta).toBeCloseTo(0.65);
  moveView(control, 'reset');
  expect(camera.position.length()).toBeCloseTo(defaultView.distance);
  expect(control.update).toHaveBeenCalledTimes(3);
});
