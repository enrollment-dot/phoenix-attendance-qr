// Save a generated file (QR PNG, CSV export) across desktop and iOS.
// iOS Safari / in-app browsers / home-screen PWAs often ignore the
// `download` attribute on blob:/data: URLs, so on iOS we hand the file to
// the native share sheet (Save Image / Save to Files). Desktop keeps the
// normal anchor download.
export function isIOS(nav = globalThis.navigator) {
  const ua = nav?.userAgent || '';
  return /iPhone|iPad|iPod/.test(ua) || (nav?.platform === 'MacIntel' && nav?.maxTouchPoints > 1);
}

export async function saveFile(blob, filename, env = {}) {
  const nav = env.navigator ?? globalThis.navigator;
  const doc = env.document ?? globalThis.document;
  const urlApi = env.URL ?? globalThis.URL;
  if (isIOS(nav) && typeof nav?.share === 'function') {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (typeof nav.canShare !== 'function' || nav.canShare({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: filename });
        return 'shared';
      } catch (error) {
        if (error?.name === 'AbortError') return 'cancelled';
        // fall through to anchor download
      }
    }
  }
  const url = urlApi.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => urlApi.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export function canvasBlob(canvas, type = 'image/png') {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not prepare the QR download.'))), type);
    } else {
      // Very old fallback: data URL -> blob
      const dataUrl = canvas.toDataURL(type);
      const [head, body] = dataUrl.split(',');
      const mime = /:(.*?);/.exec(head)?.[1] || type;
      const bytes = atob(body);
      const buf = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i += 1) buf[i] = bytes.charCodeAt(i);
      resolve(new Blob([buf], { type: mime }));
    }
  });
}
