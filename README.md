# Coworking-API

Backend för en bokningsplattform för ett coworking space. Användare registrerar sig, loggar in och bokar arbetsplatser och konferensrum. Administratörer hanterar rum och användare. Alla som berörs får en notis i realtid när en bokning skapas, ändras eller tas bort.

## Funktioner

- Registrering och inloggning med bcrypt och JWT
- Två roller, User och Admin, med rollbaserad åtkomstkontroll (RBAC)
- Rum: Admin skapar, ändrar och tar bort. Alla inloggade kan se rummen.
- Bokningar med kontroll av datum och dubbelbokning. Bara den som skapat bokningen, eller en Admin, får ändra eller ta bort den.
- Admin kan se och ta bort användare. Användarens bokningar tas bort samtidigt.
- Notiser i realtid med socket.io
- Redis-cache för rumslistan
- Loggning med winston och en gemensam felhanterare
- Säkerhet: Helmet, begränsat antal inloggningsförsök och kontroll av all indata

## Teknik

Node.js 24, Express 5, MongoDB Atlas med Mongoose 9, bcrypt, jsonwebtoken, socket.io, Redis, winston, Helmet och express-rate-limit.

## Struktur

```
src/
  server.js              startar allt: databas, Redis, HTTP-server och socket.io
  app.js                 Express-appen: middleware i rätt ordning och rutterna
  socket.js              socket.io: inloggning med token och notiser
  config/
    db.js                anslutning till MongoDB
    redis.js             anslutning till Redis och cachefunktionerna
    logger.js            winston-loggern
  models/                User, Room och Booking (Mongoose-scheman)
  routes/                vilken adress och metod som går till vilken funktion
  controllers/           det som händer i varje rutt
  middleware/
    auth.js              requireAuth (401) och requireRole (403)
    loadOwnBooking.js    hämtar en bokning och kollar att den är din
    requestLogger.js     loggar varje förfrågan
    rateLimit.js         begränsar inloggningsförsök
    errors.js            404 och den gemensamma felhanteraren
  utils/
    bookingRules.js      kontroll av tider och krockfiltret
    validation.js        isText och isId
    httpError.js         skapar ett fel med statuskod
public/notiser.html      testsida för notiserna
scripts/                 seed.js (exempelrum), make-admin.js och test-user.js
test/                    enhetstester, körs med npm test
requests.http            alla förfrågningar för att testa API:t
```

## Kör lokalt

1. Installera Node.js 22.9 eller senare (projektet är byggt med Node 24).
2. Installera paketen:
   ```
   npm install
   ```
3. Kopiera `.env.example` till `.env` och fyll i värdena (se tabellen nedanför). Skapa en egen JWT-hemlighet med:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
4. Valfritt: starta Redis i Docker. Utan Redis fungerar allt, men utan cache.
   ```
   docker run -d --name redis -p 6379:6379 redis:7
   ```
5. Starta servern. Den startar om av sig själv när du sparar en fil.
   ```
   npm run dev
   ```
6. Lägg in exempelrum: `npm run seed`
7. Gör en Admin: registrera en användare via API:t och kör sedan `npm run make-admin -- användarnamn`. Logga in igen för att få en token med den nya rollen.
8. Testa API:t med `requests.http` och tillägget REST Client i VS Code, eller med Postman. Notiserna syns på http://localhost:3000/notiser.html.
9. Kör testerna: `npm test`

### Miljövariabler

| Namn | Exempel | Vad den gör |
| --- | --- | --- |
| `PORT` | `3000` | Porten servern lyssnar på |
| `MONGODB_URI` | `mongodb+srv://…/coworking` | Länken till databasen i Atlas |
| `JWT_SECRET` | 64 slumpade hextecken | Hemligheten som signerar inloggningstoken |
| `JWT_EXPIRES_IN` | `1h` | Hur länge en token gäller |
| `REDIS_URL` | `redis://localhost:6379` | Redis för cachen. Saknas den körs appen utan cache. |
| `NODE_ENV` | `development` eller `production` | Styr loggformatet, och i `production` litar appen på en proxy framför sig |

### Skript

| Kommando | Vad det gör |
| --- | --- |
| `npm run dev` | Startar servern och startar om den när en fil sparas |
| `npm start` | Startar servern utan omstart vid ändringar, som i produktion |
| `npm test` | Kör enhetstesterna i `test/` |
| `npm run seed` | Lägger in fyra exempelrum om det inte finns några |
| `npm run make-admin -- namn` | Gör en registrerad användare till Admin |

## API-dokumentation

Alla svar är JSON. Skyddade rutter kräver headern:

```
Authorization: Bearer <token från POST /login>
```

Datum skickas i ISO-format, till exempel `2027-01-15T09:00:00Z` (UTC) eller `2027-01-15T10:00:00+01:00` (svensk vintertid).

### Alla rutter

| Metod | Rutt | Vem | Body | Svar |
| --- | --- | --- | --- | --- |
| POST | `/register` | Alla | `username`, `password` | 201, 400, 409, 429 |
| POST | `/login` | Alla | `username`, `password` | 200, 400, 401, 429 |
| GET | `/me` | Inloggad | | 200, 401 |
| GET | `/rooms` | Inloggad | | 200 (cachas i 60 sekunder) |
| GET | `/rooms/:id` | Inloggad | | 200, 404 |
| POST | `/rooms` | Admin | `name`, `capacity`, `type` | 201, 400, 403 |
| PUT | `/rooms/:id` | Admin | `name`, `capacity` och/eller `type` | 200, 400, 403, 404 |
| DELETE | `/rooms/:id` | Admin | | 204, 403, 404 |
| GET | `/bookings` | Inloggad | | 200: egna för User, alla för Admin |
| GET | `/bookings/:id` | Ägaren eller Admin | | 200, 403, 404 |
| POST | `/bookings` | Inloggad | `roomId`, `startTime`, `endTime` | 201, 400, 404, 409 |
| PUT | `/bookings/:id` | Ägaren eller Admin | `roomId`, `startTime` och/eller `endTime` | 200, 400, 403, 404, 409 |
| DELETE | `/bookings/:id` | Ägaren eller Admin | | 204, 403, 404 |
| GET | `/users` | Admin | | 200, 403 |
| DELETE | `/users/:id` | Admin | | 204, 400, 403, 404 |
| GET | `/health` | Alla | | 200 |

Vid PUT behåller fält som inte skickas sitt gamla värde.

### Statuskoder och fel

Alla fel har samma form:

```json
{ "error": "Rummet är redan bokat den tiden" }
```

Fel i ett schema listar alla fält som är fel:

```json
{ "error": "Ogiltiga fält", "details": ["type måste vara workspace eller conference"] }
```

| Kod | Betyder |
| --- | --- |
| 200 | OK |
| 201 | Skapad |
| 204 | Borttagen, inget innehåll |
| 400 | Fel i indata: fält saknas, fel typ, ogiltigt datum eller sluttid före starttid |
| 401 | Inte inloggad, eller en ogiltig eller utgången token |
| 403 | Inloggad, men inte tillåtet: fel roll eller inte din bokning |
| 404 | Finns inte |
| 409 | Krock: användarnamnet är upptaget eller rummet är redan bokat |
| 429 | För många inloggningsförsök, vänta en stund |
| 500 | Fel i servern. Detaljerna loggas, men visas aldrig för klienten. |

### Inloggning

**POST /register**

```json
{ "username": "anna", "password": "hemligt123" }
```

Användarnamnet ska vara 3–30 tecken och lösenordet 8–72 tecken. Rollen blir alltid `User`, även om bodyn innehåller `"role": "Admin"`. Svar 201:

```json
{ "_id": "6750f1c2a1b2c3d4e5f60718", "username": "anna", "role": "User" }
```

**POST /login** tar samma body. Svar 200:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…",
  "user": { "_id": "6750f1c2a1b2c3d4e5f60718", "username": "anna", "role": "User" }
}
```

Fel namn och fel lösenord ger samma svar, 401 "Fel användarnamn eller lösenord", så att ingen kan ta reda på vilka användarnamn som finns.

**GET /me** visar innehållet i din token: `{ "user": { "id": "…", "username": "anna", "role": "User", "iat": …, "exp": … } }`.

### Rum

**POST /rooms** (Admin)

```json
{ "name": "Konferensrum 1", "capacity": 8, "type": "conference" }
```

`type` är `workspace` eller `conference`, och `capacity` måste vara minst 1. Svar 201:

```json
{ "_id": "6750f2d3a1b2c3d4e5f60720", "name": "Konferensrum 1", "capacity": 8, "type": "conference", "__v": 0 }
```

**GET /rooms** ger en lista med samma form, sorterad på namn. Headern `X-Cache` visar om svaret kom från Redis (`HIT`) eller databasen (`MISS`).

**DELETE /rooms/:id** tar även bort rummets bokningar, och de som hade bokat får en notis.

### Bokningar

**POST /bookings**

```json
{
  "roomId": "6750f2d3a1b2c3d4e5f60720",
  "startTime": "2027-01-15T09:00:00Z",
  "endTime": "2027-01-15T11:00:00Z"
}
```

Svar 201:

```json
{
  "_id": "6750f3e4a1b2c3d4e5f60730",
  "roomId": "6750f2d3a1b2c3d4e5f60720",
  "userId": "6750f1c2a1b2c3d4e5f60718",
  "startTime": "2027-01-15T09:00:00.000Z",
  "endTime": "2027-01-15T11:00:00.000Z",
  "__v": 0
}
```

`userId` tas alltid från token, aldrig från bodyn. Kontrollerna:

- `roomId` måste vara ett giltigt id (400) och rummet måste finnas (404).
- Tiderna måste gå att läsa, sluttiden måste vara efter starttiden och starttiden får inte ha passerat (400).
- Rummet får inte vara bokat under någon del av tiden (409). Två bokningar krockar om den gamla börjar innan den nya slutar och slutar efter att den nya börjar. En bokning som slutar 11:00 krockar alltså inte med en som börjar 11:00.

**GET /bookings** ger bokningarna sorterade på starttid, med rummets namn och användarens namn:

```json
[
  {
    "_id": "6750f3e4a1b2c3d4e5f60730",
    "roomId": { "_id": "6750f2d3a1b2c3d4e5f60720", "name": "Konferensrum 1", "type": "conference", "capacity": 8 },
    "userId": { "_id": "6750f1c2a1b2c3d4e5f60718", "username": "anna" },
    "startTime": "2027-01-15T09:00:00.000Z",
    "endTime": "2027-01-15T11:00:00.000Z",
    "__v": 0
  }
]
```

En User ser bara sina egna bokningar. En Admin ser alla och kan visa en användares bokningar med `GET /bookings?userId=<id>`.

**PUT /bookings/:id** kör samma kontroller som när bokningen skapades. Bokningen själv räknas inte som en krock.

### Användare (Admin)

**GET /users** ger alla användare, utan lösenordshashar.

**DELETE /users/:id** tar bort användaren och alla användarens bokningar. En Admin kan inte ta bort sitt eget konto.

## Realtidsnotiser

Klienten ansluter med socket.io och skickar sin token:

```js
const socket = io("http://localhost:3000", { auth: { token } });
socket.on("booking:created", (note) => console.log(note));
```

Utan giltig token avvisas anslutningen med felet "Logga in först".

| Händelse | När |
| --- | --- |
| `booking:created` | En bokning skapas |
| `booking:updated` | En bokning ändras |
| `booking:deleted` | En bokning tas bort, även när ett rum tas bort |

Notisen går till den som äger bokningen och till alla som är Admin:

```json
{
  "message": "En bokning har skapats",
  "by": "anna",
  "at": "2026-12-12T10:15:00.000Z",
  "booking": {
    "id": "6750f3e4a1b2c3d4e5f60730",
    "roomId": "6750f2d3a1b2c3d4e5f60720",
    "userId": "6750f1c2a1b2c3d4e5f60718",
    "startTime": "2027-01-15T09:00:00.000Z",
    "endTime": "2027-01-15T11:00:00.000Z"
  }
}
```

Testsidan `/notiser.html` loggar in och visar notiserna live.

## Cache

`GET /rooms` läser först från Redis. Saknas datan hämtas den från MongoDB och sparas i 60 sekunder under nyckeln `rooms:all`. När ett rum skapas, ändras eller tas bort raderas nyckeln. Bokningar cachas inte, eftersom de är personliga. Om Redis inte svarar fungerar API:t som vanligt, bara utan cache.

## Loggning

winston loggar varje förfrågan med metod, adress, status och tid i millisekunder, och varje serverfel med stacken. Loggarna hamnar i `logs/combined.log`, `logs/error.log` och i terminalen. Bodyn loggas aldrig, så lösenord och tokens hamnar aldrig i loggarna.

## Säkerhet

- Lösenord hashas med bcrypt och hashen skickas aldrig ut i något svar.
- Token är signerad med `JWT_SECRET`, gäller en timme och innehåller inga hemligheter.
- Varje skyddad rutt går i ordningen vem är du (401), får du (403) och är det din bokning (403).
- Servern väljer vilka fält som sparas. Ingen kan sätta sin egen roll eller boka i någon annans namn.
- Indata kontrolleras innan den når databasen, så ett objekt som `{ "$ne": null }` stoppas med 400.
- Helmet sätter säkerhetsheaders och tar bort `X-Powered-By`, så att ingen ser att servern kör Express.
- Högst 50 försök per kvart på `/login` och `/register`, mot gissning av lösenord.
- Hemligheter ligger i `.env`, som står i `.gitignore`. De hamnar aldrig i koden eller i Git.
- Headern `X-Forwarded-For` litas bara på i produktion, bakom en proxy. Annars skulle vem som helst kunna fejka sin IP-adress och slippa förbi gränsen för inloggningsförsök.
- När en användare tas bort försvinner även användarens bokningar.

## Docker

Appen kan också köras i Docker med den medföljande `Dockerfile`:

```
docker build -t coworking-api .
docker run --env-file .env -p 3000:3000 coworking-api
```

Imagen bygger på `node:24-alpine`, innehåller bara de paket som behövs i produktion och körs som användaren `node`, inte som root.

## Begränsningar och vidareutveckling

- Två förfrågningar som kommer exakt samtidigt kan i teorin båda klara krockkontrollen. En transaktion i MongoDB skulle stänga det fönstret.
- En token gäller tills den går ut, även om användarens roll ändras under tiden.
- Notiserna skickas bara till de anslutna klienterna. En användare som inte är ansluten missar notisen.
- Appen är inte driftsatt, men den är förberedd för det: `npm start`, porten från `PORT`, hälsokontroll på `/health` och en `Dockerfile`.
