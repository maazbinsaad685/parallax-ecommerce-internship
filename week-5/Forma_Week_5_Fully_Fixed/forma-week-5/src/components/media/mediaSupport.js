export const hasModel = (product) =>
  typeof product.model3d === 'string' && /\.(gltf|glb)$/i.test(product.model3d);

let webglSupported;

export function supportsWebGL() {
  try {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('noWebGL'))
      return false;
    if (webglSupported !== undefined) return webglSupported;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    webglSupported = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return webglSupported;
  } catch {
    return false;
  }
}

export function adjustView(view, key) {
  const next = { ...view };
  if (key === 'ArrowLeft') next.azimuth -= 0.15;
  if (key === 'ArrowRight') next.azimuth += 0.15;
  if (key === 'ArrowUp') next.polar -= 0.15;
  if (key === 'ArrowDown') next.polar += 0.15;
  if (key === '+' || key === '=') next.distance *= 0.85;
  if (key === '-') next.distance /= 0.85;
  next.polar = Math.max(0.2, Math.min(Math.PI - 0.2, next.polar));
  next.distance = Math.max(2.5, Math.min(7, next.distance));
  return next;
}
export const defaultView = { azimuth: 0.6, polar: 1.2, distance: 4 };
