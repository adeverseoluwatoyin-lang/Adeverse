/**
 * Shared PNG export frame for ADEVERSE mobile-screen downloads.
 * The output is exactly 360 × 800 CSS-pixel proportions (9:20), with
 * a 20px safe margin on every side. The complete source is contained
 * without cropping or creating a second scrollable page.
 */
export function fitCanvasToAndroidScreen(source: HTMLCanvasElement): HTMLCanvasElement {
  const width = 360;
  const height = 800;
  const padding = 20;
  const output = document.createElement('canvas');
  output.width = width;
  output.height = height;
  const context = output.getContext('2d');
  if (!context) throw new Error('Could not prepare the 360 × 800 PNG.');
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
