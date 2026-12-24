import {translate} from './i18n.js?v=20261224-3';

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
export function cameraErrorKey(error) {
  if (!error) return 'cameraMissing';
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') return 'cameraDenied';
  if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') return 'cameraNotFound';
  if (error.name === 'NotReadableError' || error.name === 'AbortError') return 'cameraBusy';
  return 'cameraOther';
}

export function cameraError(error, language = 'sv') { return translate(cameraErrorKey(error), language); }
