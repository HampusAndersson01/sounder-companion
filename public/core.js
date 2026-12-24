/** Accept only actual HTTPS Sounder card URLs; remove tracking and fragments. */
export function validateCard(raw) {
  try {
    const url = new URL(String(raw).trim());
    if (url.protocol !== 'https:' || url.hostname !== 'game.sounder.se' || url.port || url.username || url.password) return null;
    if (!/^\/v\/[a-z\d]{5}\/?$/i.test(url.pathname)) return null;
    return 'https://game.sounder.se' + url.pathname.replace(/\/$/, '');
  } catch {
    return null;
  }
}
export function cameraError(error) {
  if (!error) return 'Kameran saknas. Välj en bild eller klistra in länken.';
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') return 'Kameraåtkomst är inte tillåten. Tillåt kameran i webbläsaren eller välj en bild.';
  if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') return 'Ingen kamera hittades. Välj en bild eller klistra in en länk.';
  if (error.name === 'NotReadableError' || error.name === 'AbortError') return 'Kameran är upptagen eller kunde inte starta. Försök igen eller välj en bild.';
  return 'Kameran kunde inte starta. Försök igen eller använd en bild.';
}
