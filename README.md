# Sounder Companion

A small, mobile-first companion for the Sounder board game.

**[Try the live demo](https://sounder.nmless.xyz/)**

## The motivation

During a game of Sounder, each new card involves finding the QR code, opening the linked site and starting its video. Repeating those steps interrupts the round, and the player interface can reveal information the players are trying to guess.

I built this companion to make the card-scanning part of the game quicker and more consistent, while keeping playback under the control of Sounder's official player.

## Features

- Scan a card with your device camera, with flashlight support on compatible devices.
- Decode QR codes from a saved image or paste a card link instead.
- Validate links against the official Sounder card URL format before opening them.
- Keep the interface free from answer metadata: the companion does not retrieve the answer or media.
- Switch between English and Swedish on any screen using the top-right flag selector. The first supported browser language is selected by default, with Swedish as the fallback; your preference stays on your device.
- In-device QR decoding, clear error messages, and no accounts, analytics or image uploads.
- Open the official player in a new tab when ready; return to the companion for the next card.

The companion is an independent, unofficial project. It does not host, retrieve, embed or control Sounder audio or video; the official player may display information and require a further interaction to start playback.

## Architecture

A static HTML, CSS and JavaScript application served by Nginx. Browser camera access and local QR decoding use the native BarcodeDetector API where available, with bundled jsQR as a fallback. Camera frames and selected images never leave the browser. Card links are validated locally; only an explicit click opens the official website. Language preference is the only persistent browser setting.

The container is read-only, runs without additional capabilities or privileges, and includes a health endpoint and conservative resource limits. No backend, database, external scripts or API keys are needed.

## Run locally

These instructions are for authorized installations. Requires Node.js for the tests. For local development, Python provides a convenient static server.

```sh
npm test
python3 -m http.server 8080 -d public
```

Open http://localhost:8080. Camera access requires HTTPS or a trusted local origin, and browser camera permission.

Optional browser smoke tests use Playwright and Chromium:

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/browser.cjs
```

## Deploy

For authorized deployments, build using Docker Compose:

```sh
SOUNDER_PORT=8080 docker compose up -d --build
```

By default, the service binds to loopback. Set `SOUNDER_BIND_IP` and `SOUNDER_PORT` explicitly when exposing it through an HTTPS reverse proxy or tunnel. Port 0 allows Docker to select an available port for an initial local test. For a permanent route, reserve a stable port and configure the proxy to forward to that address. Verify `/healthz` and the public HTTPS entry point after deployment.

Coolify can deploy the Compose file from this repository. For installations without repository access, `compose.inline.yaml` contains an equivalent compressed bundle of the static assets and Nginx configuration. Rebuild that bundle whenever public assets change. When releasing frontend changes, bump the shared asset version query in the HTML entry points and module imports to invalidate cached responses.

## Third-party notices

- jsQR, MIT license: [public/jsQR.LICENSE](public/jsQR.LICENSE).
- Fredoka and DM Sans, SIL Open Font License: [Fredoka](public/fonts/LICENSE-Fredoka.txt) and [DM Sans](public/fonts/LICENSE-DMSans.txt).

No Sounder recordings, external player code or copyrighted music are included. Sounder is the property of its respective rights holders. Third-party licenses apply to their respective components. 

## License

Original project material is proprietary (all rights reserved). See [LICENSE](LICENSE). For commercial licensing or other permissions, contact kontakt@hawebbyra.se. Third-party licenses remain unchanged.
