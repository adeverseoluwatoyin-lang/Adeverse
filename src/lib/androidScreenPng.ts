/**
 * Android screen PNG renderer. Content is never shrunk to fit one screen.
 * Each page is a separate 1080 × 2400 bitmap (360 × 800 logical pixels at 3x).
 */
export const ANDROID_PNG_LAYOUT = {
  width: 360, height: 800, pixelRatio: 3, sideMargin: 20,
  buttonHeight: 52, inputHeight: 56, borderRadius: 14,
  titleFontSize: 24, bodyFontSize: 15,
} as const;

export function splitCanvasIntoAndroidScreens(source: HTMLCanvasElement): HTMLCanvasElement[] {
  const outputWidth = ANDROID_PNG_LAYOUT.width * ANDROID_PNG_LAYOUT.pixelRatio;
  const outputHeight = ANDROID_PNG_LAYOUT.height * ANDROID_PNG_LAYOUT.pixelRatio;
  const scale = outputWidth / source.width;
  const scaledHeight = Math.ceil(source.height * scale);
  const pageCount = Math.max(1, Math.ceil(scaledHeight / outputHeight));
  return Array.from({ length: pageCount }, (_, index) => {
    const page = document.createElement('canvas');
    page.width = outputWidth;
    page.height = outputHeight;
    const context = page.getContext('2d');
    if (!context) throw new Error('Could not prepare the HD Android PNG.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, outputWidth, outputHeight);
    const sourceY = index * outputHeight / scale;
    const sourceHeight = Math.min(outputHeight / scale, source.height - sourceY);
    if (sourceHeight > 0) context.drawImage(source, 0, sourceY, source.width, sourceHeight, 0, 0, outputWidth, sourceHeight * scale);
    return page;
  });
}

export async function downloadAndroidScreenPages(source: HTMLCanvasElement, filename: string): Promise<void> {
  const pages = splitCanvasIntoAndroidScreens(source);
  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index];
    const suffix = pages.length > 1 ? '-page-' + String(index + 1).padStart(2, '0') + '-of-' + String(pages.length).padStart(2, '0') : '';
    const link = document.createElement('a');
    link.download = filename.replace(/\\.png$/i, '') + suffix + '.png';
    link.href = page.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (index < pages.length - 1) await new Promise(resolve => window.setTimeout(resolve, 350));
  }
}
