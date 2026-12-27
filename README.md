# Sounder Companion

A mobile-first QR companion for Sounder. This repository contains the latest version of the original Sites prototype, packaged to run on a self-hosted Node.js server.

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

The server adapter runs the original Worker handler locally. The source HTML, QR library and Worker files are in `src/`. Generated files go in `dist/` and are built inside the container.

## Verification

`npm test` builds the source, starts a local server and checks its HTTP routes, static assets and health endpoint. It does not access external media or require a physical camera.

## Third-party components and rights

This independent project is not affiliated with Sounder. The repository contains no recordings or copyrighted music. Third-party services and fonts remain subject to their own terms and licenses. The bundled jsQR library is covered by [its license notice](src/jsQR.LICENSE).

Original project material is proprietary. See [LICENSE](LICENSE). Commercial licensing: kontakt@hawebbyra.se.
