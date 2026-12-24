# QR-spelaren för Sounder-kort

En fristående mobil QR-läsare. Kamerabilder och valda bilder analyseras lokalt; du bekräftar själv öppning av kortet i Sounders officiella spelare. Appen hämtar inte Sounder-innehåll, spelar inte upp ljud och lagrar varken kamerabilder eller kortkoder. Ett kort kräver en HTTPS-länk på game.sounder.se/v/ följt av fem alfanumeriska tecken enligt ursprungssajtens verifiering.

Ursprung: Hampus' Sites-projekt Sounder, source commit 6e54bc7921e8dde533f1f57497091988cdead0a2. Återanvänder QR-avkodaren jsQR från originalet under medföljande MIT-licens. Inga ursprungliga arbetsfiler behöver ändras.

## Lokal testning
`npm test`
`python3 -m http.server 8080 -d public`

## Coolify
Deploy Compose från denna katalog i egen applikation. Ingen databas, inga secrets, inga externa JS-bibliotek. Konfigurera `SOUNDER_BIND_IP` till homelabbets verifierade LAN-adress och `SOUNDER_PORT` till en ledig, reserverad port. Standardporten 0 låter Docker allokera port atomiskt vid första teststarten; avläs den med Docker/Coolify, reservera den för appen, konfigurera den explicit innan permanent tunnelrutt. Skapa endast den nya hostnamnsrutten sounder.nmless.xyz → http://SERVER_LAN_IP:PORT i befintliga nmless-main-tunneln. Bevara originalets privata åtkomst med befintliga Cloudflare Access-policyn för användarens privata appar (inte en bredare publik policy).

Efter deploy, verifiera /healthz via LAN-origin och HTTPS via Cloudflare, plus att en obehörig webbläsare inte kringgår Access. Kameran behöver HTTPS och användarens uttryckliga kameratillåtelse. Vid kameraavslag, välj fotofil eller klistra in länken. Inga API-nycklar behövs.

### Utan Git-repository
`compose.inline.yaml` innehåller ett komprimerat arkiv med exakt samma statiska källfiler och nginx-konfiguration, och kan klistras in i Coolifys Docker Compose-fält. Den hämtar bara nginx-imagen, inte ljud, media eller kod från Sounder. Docker skapar portmappningen. Förvara även den vanliga källkoden för framtida ändringar.

### Teststatus
`npm test`: validering av officiella länkar, ogiltiga värdnamn och kamerafel samt verklig avkodning av lokalt skapad QR-bild. `tests/browser.cjs` innehåller browserflödestester (installera Playwright och Chromium först, kör `node tests/browser.cjs`); browser- och Docker-runtimeverifikation krävs om miljön där appen byggs saknar dessa.
