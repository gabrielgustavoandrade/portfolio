type Gl = WebGLRenderingContext | WebGL2RenderingContext;

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

/** Frames to wait where the browser cannot say whether it is done. */
const BLIND_WAIT = 30;

/**
 * Waits until the driver has compiled every program, then says whether they all
 * linked. Asking for LINK_STATUS any earlier blocks the page until it is done,
 * which can take most of a second on a first visit.
 */
export async function programsReady(
  gl: Gl,
  programs: readonly WebGLProgram[],
): Promise<boolean> {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  if (ext) {
    const done = () =>
      gl.isContextLost() ||
      programs.every((p) =>
        gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR),
      );
    while (!done()) await nextFrame();
  } else {
    for (let i = 0; i < BLIND_WAIT; i += 1) await nextFrame();
  }
  return (
    !gl.isContextLost() &&
    programs.every((p) => gl.getProgramParameter(p, gl.LINK_STATUS))
  );
}
