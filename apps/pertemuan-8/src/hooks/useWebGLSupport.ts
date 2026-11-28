let cached: boolean | null = null;

/** WebGL2 tersedia? Dicek sekali lalu disimpan. */
export function supportsWebGL2(): boolean {
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2');
    cached = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
