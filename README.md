# Sounder Companion

An independent, mobile-first companion for Sounder game cards. Built to make repeated QR scanning during a game night simpler, with local camera and image decoding, manual link input, Swedish and English interfaces, and optional device-orientation interaction.

**Live project:** https://sounder.nmless.xyz/

The application runs on a lightweight self-hosted Node.js server and does not require user accounts.

## Run locally

Requires Node.js 22 or later. No npm dependencies or API keys are required.

```sh
npm run build
npm test
npm start
```

Open http://localhost:8080. Camera access requires HTTPS or localhost and permission from the browser.

## Deploy with Docker Compose

```sh
SOUNDER_PORT=8080 docker compose up -d --build
```

The container listens on port 8080, runs as a non-root user, and has a read-only filesystem. The `/healthz` endpoint checks server availability. The application stores no server-side data.

For Coolify, select Docker Compose as the build pack, set the base directory to `/` and the Compose file to `/compose.yaml`. Set `SOUNDER_PORT` to the host port reserved for the existing tunnel and preserve its `SOUNDER_BIND_IP` configuration. The public endpoint should use HTTPS. No persistent volume is required.

The server adapter runs the Worker handler locally. The build packages the browser assets and the Worker into `dist/server/index.js`, which is also used in the Docker image.

## Project layout

- `src/index.html` contains the screen markup and `src/styles.css` contains the styles.
- `src/client/app.js` wires the screens and controls together. The scanner, sensor and countdown flow, and player each have their own module.
- `src/client/ui.js` handles panel visibility, language selection, and the legal dialog. The translation strings live in `src/client/translations.js`.
- `src/worker.js` serves the browser assets and resolves card links.

## Verification

`npm test` checks the HTTP routes and browser assets and exercises the scan-to-play and language flows with simulated browser inputs. It does not access external media or require a physical camera.

## Third-party components and rights

This independent project is not affiliated with Sounder. The repository contains no recordings or copyrighted music. Third-party services and fonts remain subject to their own terms and licenses. The bundled [jsQR library notice](src/jsQR.LICENSE) is Apache License 2.0; [Lucide icons](src/icons.svg) carry their ISC notice. Fredoka and DM Sans are loaded through Google Fonts and remain subject to their own licenses.

Original project material is proprietary. See [LICENSE](LICENSE). Commercial licensing: kontakt@hawebbyra.se.
