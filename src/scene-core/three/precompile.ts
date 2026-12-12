import * as THREE from 'three';

/**
 * Compiles every material under `object` before it is first drawn (in parallel
 * where the GPU supports KHR_parallel_shader_compile), so a first draw never
 * stops the frame to compile and link a shader.
 *
 * The scenes draw into the postprocessing composer's buffer, not the screen,
 * and three builds a different program for an offscreen target (linear output
 * rather than sRGB). Compiling against the screen would build programs the
 * render then throws away, and the real ones would still compile mid-walk. So
 * the compile runs with a stand-in offscreen target bound.
 */
export function precompile(gl: THREE.WebGLRenderer, object: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene) {
  const prev = gl.getRenderTarget();
  const stand = new THREE.WebGLRenderTarget(1, 1);
  gl.setRenderTarget(stand);
  // compileAsync builds its programs synchronously, then waits for them: the
  // target only has to be bound for the call itself.
  const done = gl.compileAsync(object, camera, scene);
  gl.setRenderTarget(prev);
  stand.dispose();
  return done;
}
