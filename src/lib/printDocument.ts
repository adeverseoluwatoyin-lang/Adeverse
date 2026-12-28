export async function printElement(element: HTMLElement | null, title: string) {
  if (!element) throw new Error('The document preview is not available yet.');
  const popup = window.open('', '_blank');
  if (!popup) throw new Error('Your browser blocked the print window. Allow pop-ups for ADEVERSE and try again.');
  const styles = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .map(link => '<link rel="stylesheet" href="' + link.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">')
    .join('');
  const inlineStyles = Array.from(document.querySelectorAll('style')).map(style => style.outerHTML).join('');
  const clone = element.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('button, input, select, textarea, .no-print').forEach(node => node.remove());
  popup.document.open();
  popup.document.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    title.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] || c)) +
    '</title>' + styles + inlineStyles + '<style>@page{size:A4;margin:12mm}html,body{background:#fff!important;color:#17212b!important;margin:0!important;padding:0!important}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}.pdf-export-root{display:block!important;visibility:visible!important;position:static!important;overflow:visible!important;max-width:none!important;width:100%!important}.pdf-export-root *{visibility:visible!important}.academic-paper{box-sizing:border-box;width:210mm!important;max-width:210mm!important;height:auto!important;min-height:297mm!important;overflow:visible!important;margin:0 auto!important;box-shadow:none!important}.academic-paper:has(.u25-letterhead){height:auto!important;min-height:297mm!important;overflow:visible!important}.academic-paper:has(.u25-letterhead) .paper-letter{height:auto!important;min-height:0!important;overflow:visible!important}.academic-paper:has(.u25-letterhead) .u25-letter-footer{break-inside:avoid!important;page-break-inside:avoid!important}.paper-timetable tr{break-inside:avoid!important;page-break-inside:avoid!important}.doc-section{break-inside:avoid!important;page-break-inside:avoid!important}img{max-width:100%;height:auto}button,.no-print{display:none!important}@media print{.pdf-export-root{break-inside:auto!important}.academic-paper{break-inside:auto!important}}</style></head><body><main class="pdf-export-root"></main></body></html>');
  popup.document.close();
  popup.document.querySelector('main')?.appendChild(clone);
  try { await popup.document.fonts.ready; } catch {}
  const images = Array.from(popup.document.images);
  await Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise<void>(resolve => {
    img.onload = () => resolve(); img.onerror = () => resolve();
    window.setTimeout(resolve, 5000);
  })));
  popup.focus();
  window.setTimeout(() => { try { popup.print(); } catch {} }, 250);
}
