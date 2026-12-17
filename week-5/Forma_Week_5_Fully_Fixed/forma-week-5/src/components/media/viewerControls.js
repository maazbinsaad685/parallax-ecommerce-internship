import { Spherical, Vector3 } from 'three';
import { adjustView, defaultView } from './mediaSupport';

export function moveView(control, key, initialPosition) {
  if (!control) return;
  if (key === 'reset' && initialPosition) {
    control.object.position.fromArray(initialPosition);
    control.update();
    return;
  }
  const view =
    key === 'reset'
      ? defaultView
      : adjustView(
          {
            azimuth: control.getAzimuthalAngle(),
            polar: control.getPolarAngle(),
            distance: control.getDistance(),
          },
          key,
        );
  const offset = new Vector3().setFromSpherical(
    new Spherical(view.distance, view.polar, view.azimuth),
  );
  control.object.position.copy(control.target).add(offset);
  control.update();
}
