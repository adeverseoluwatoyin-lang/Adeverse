/**
 * Fit a complete exported document onto a standard modern Android portrait
 * screen image. Output is always 1080 × 2400 (20:9); the full source is
 * contained without cropping or introducing a second scrollable page.
 */
export function fitCanvasToAndroidScreen(source: HTMLCanvasElement): HTMLCanvasElement {
  const width = 1080;
  const height = 2400;
  const padding = 44;
  const output = document.createElement('canvas');
  output.width = width;
  output.height = height;
  const context = output.getContext('2d');
  if (!context) throw new Error('Could not prepare the Android-sized PNG.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  const availableWidth = width - padding * 2;
  const availableHeight = height - padding * 2;
  const scale = Math.min(availableWidth / source.width, availableHeight / source.height);
  const drawWidth = Math.round(source.width * scale);
  const drawHeight = Math.round(source.height * scale);
  const x = Math.round((width - drawWidth) / 2);
  const y = Math.round((height - drawHeight) / 2);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, x, y, drawWidth, drawHeight);
  return output;
}
