import { getElement as $, setLocalizedText } from './ui.js';

export function parseCardUrl(raw) {
  try {
    const u = new URL(String(raw).trim());
    if (
      u.protocol !== 'https:' ||
      u.hostname !== 'game.sounder.se' ||
      u.port ||
      u.username ||
      u.password ||
      !/^\/v\/[a-z0-9]{5}\/?$/i.test(u.pathname)
    )
      return null;
    return 'https://game.sounder.se' + u.pathname.replace(/\/$/, '');
  } catch {
    return null;
  }
}

export function createScanner({ onScan }) {
  let stream = null;
  let scanToken = 0;
  function stopCamera() {
    scanToken++;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    $('camera').srcObject = null;
  }
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  function setScanStatus(message, state) {
    const permissionDenied = state === 'permission';
    const invalidCode = state === 'invalid';
    $('scan').classList.toggle('scan-permission', permissionDenied);
    $('scan').classList.toggle('scan-error', permissionDenied || invalidCode);
    setLocalizedText('scanStatus', message);
    setLocalizedText(
      'scanTitle',
      permissionDenied
        ? 'Kameraåtkomst nekad'
        : invalidCode
          ? 'Ogiltig QR-kod'
          : 'Placera QR-koden i ramen',
    );
  }

  function decode(source, width, height) {
    const ratio = Math.min(1, 800 / Math.max(width, height));
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    return window.jsQR(data.data, data.width, data.height, {
      inversionAttempts: 'attemptBoth',
    })?.data;
  }
  async function start() {
    stopCamera();
    setScanStatus('Rikta kameran mot QR-koden.');
    const token = scanToken;
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (token !== scanToken) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = s;
      $('camera').srcObject = s;
      await $('camera').play();
      let detector = null;
      try {
        if ('BarcodeDetector' in window)
          detector = new BarcodeDetector({ formats: ['qr_code'] });
      } catch {}
      const scan = async () => {
        if (token !== scanToken) return;
        try {
          const v = $('camera');
          if (v.readyState >= 2 && v.videoWidth) {
            let raw = null;
            if (detector) {
              try {
                raw = (await detector.detect(v))[0]?.rawValue;
              } catch {
                detector = null;
              }
            }
            if (!raw && window.jsQR)
              raw = decode(v, v.videoWidth, v.videoHeight);
            if (token !== scanToken) return;
            if (raw) {
              const url = parseCardUrl(raw);
              if (url) {
                navigator.vibrate?.(80);
                onScan(url);
                return;
              }
              setScanStatus(
                'Det är inte en Sounder-länk. Prova ett annat kort.',
                'invalid',
              );
            }
          }
        } catch {}
        setTimeout(scan, 150);
      };
      scan();
    } catch {
      if (token === scanToken)
        setScanStatus(
          'Kameran kunde inte starta. Tillåt kamera eller välj en bild / länk.',
          'permission',
        );
    }
  }
  async function scanPhoto(e) {
    const f = e.target.files[0];
    if (!f) return;
    const img = new Image(),
      url = URL.createObjectURL(f);
    try {
      await new Promise((r, j) => {
        img.onload = r;
        img.onerror = j;
        img.src = url;
      });
      const raw = decode(img, img.naturalWidth, img.naturalHeight);
      const match = parseCardUrl(raw);
      if (match) onScan(match);
      else setScanStatus('Ingen giltig QR-kod hittades i bilden.', 'invalid');
    } catch {
      setScanStatus('Bilden gick inte att läsa.', 'invalid');
    } finally {
      URL.revokeObjectURL(url);
      e.target.value = '';
    }
  }
  return { start, stop: stopCamera, scanPhoto };
}
