<div align="center">

# Sounder Companion

**Less time switching apps. More time playing.**

A mobile-first web companion for Sounder game cards, built to simplify the repeated QR-scanning experience.

[Live demo](https://sounder.nmless.xyz/) · [Portfolio case study](https://hampusandersson.dev/projects/sounder-companion)

![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black) ![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white) ![License](https://img.shields.io/badge/license-proprietary-lightgrey)

<img src="docs/homepage.png" alt="Sounder Companion homepage showing the scan button, language selector and motion sensor settings" width="270">

</div>

## The idea

During a game night, scanning each card meant opening the phone's camera, following a link and switching to another web page. Repeating that process interrupted the game, and the answer could be revealed to the person scanning.

Sounder Companion started as a small personal project to reduce that friction. The goal was to build a focused, easy-to-use interface around the repeated action of scanning the next card.

## Features

- **Dedicated QR scanner:** scan with the device camera, select an image, or enter a card link manually.
- **Local QR decoding:** camera frames and selected images are processed in the browser.
- **Mobile-first design:** large touch targets, a straightforward interface and clear fallback states.
- **Swedish and English:** automatic device-language selection with a manual language switcher.
- **Motion support:** optional device-orientation interaction and a countdown fallback.
- **Lightweight hosting:** no user accounts, database, or runtime npm dependencies.

## Technical overview

The frontend uses standard HTML, CSS and JavaScript modules, with jsQR for QR decoding. A small Node.js HTTP server serves the application and handles card lookups. The app is designed to run in a non-root Docker container and can be deployed behind an HTTPS reverse proxy.

| Layer | Technology |
| --- | --- |
| Interface | HTML, CSS, JavaScript |
| QR decoding | Browser APIs, jsQR |
| Backend | Node.js |
| Testing | Node.js built-in test runner |
| Deployment | Docker Compose, Coolify, Cloudflare Tunnel |

## Getting started

### Prerequisites

- Node.js 22 or later
- A modern browser with camera permission for scanning (HTTPS or localhost)

No package installation or API keys are required for the local server.

```bash
git clone https://github.com/HampusAndersson01/sounder-companion.git
cd sounder-companion
npm run build
npm start
```

Open [http://localhost:8080](http://localhost:8080).

To run the automated tests:

```bash
npm test
```

### Docker Compose

```bash
SOUNDER_PORT=8080 docker compose up -d --build
```

Choose an available host port. The container listens on port 8080 internally, uses a read-only filesystem, runs without root privileges and exposes a health check at `/healthz`.

| Variable | Default | Description |
| --- | --- | --- |
| `SOUNDER_PORT` | `0` | Host port; 0 requests an automatically assigned port. |
| `SOUNDER_BIND_IP` | `127.0.0.1` | Host interface to bind, normally kept local to the reverse proxy. |

For a Coolify deployment, use Docker Compose with `/compose.yaml` as the Compose file. Configure the reserved host port and binding for your environment. Use HTTPS for camera access outside localhost. No persistent volume is required.

## Project structure

```text
src/
├── index.html             Screen markup
├── styles.css             Responsive styles
├── client/                Scanner, UI, language and state modules
├── worker.js              Asset and request handler
├── jsQR.js                QR decoder
└── icons.svg              Icon sprite
tests/                     Automated regression tests
build.mjs                  Asset bundling
server.mjs                 Node.js HTTP adapter
Dockerfile                 Container build
compose.yaml               Deployment configuration
```

The build produces `dist/server/index.js`, bundling the browser assets and request handler for the standalone server and Docker image.

## Quality and privacy

The test suite covers URL validation, HTTP routes, asset delivery, language selection and simulated browser interactions. Automated tests use simulated inputs rather than external media or a real camera.

The app does not upload camera frames or selected photos. A card identifier is sent to the server for lookup; external services may process their own request and device information. The website includes information about privacy, rights and third-party services.

## License and credits

Sounder Companion is an independent personal project, not affiliated with or endorsed by Sounder or its publisher. The repository does not contain music recordings. Third-party services and content remain subject to their own rights and terms.

- [jsQR](src/jsQR.LICENSE) — included Apache License 2.0 notice
- [Lucide](src/icons.svg) — included ISC notice
- Fredoka and DM Sans — fonts loaded from Google Fonts under their respective licenses

Original project material is proprietary; no open-source license is granted. See [LICENSE](LICENSE) for details.

Created by [Hampus Andersson](https://hampusandersson.dev/). Commercial licensing enquiries: [kontakt@hawebbyra.se](mailto:kontakt@hawebbyra.se).
