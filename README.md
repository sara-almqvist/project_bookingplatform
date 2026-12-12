# Rumsbokningssystem (REST API & Realtidsnotiser)

Detta projekt är en del av utbildningen Fullstack-utvecklare vid Företagsuniversitet och kursen Backendutveckling med node.js. Det är ett backend-drivet bokningssystem för rum byggt med Node.js, Express och MongoDB. Applikationen hanterar användarautentisering med JWT, rollbaserad behörighet (användare och administratör), cachning med Redis samt realtidsnotiser via Socket.IO. Projektet inkluderar även en mycket enkel webbklient i `public/` för att testa bokningar och notiser direkt i webbläsaren.

## Teknikstack

- **Backend:** Node.js, Express
- **Databas:** MongoDB & Mongoose
- **Autentisering:** JSON Web Tokens (JWT)
- **Realtid:** Socket.IO
- **Cache:** Redis (valfritt, applikationen körs utan cache om Redis inte är tillgängligt)
- **Loggning:** Winston

---

## Kom igång lokalt

### Förkrav

- [Node.js](https://nodejs.org) (v18 eller senare rekommenderas)
- En körande instans av [MongoDB](https://mongodb.com) (lokalt eller via MongoDB Atlas)
- _(Valfritt)_ [Docker](https://docker.com) om du vill köra Redis för cachning

### Installation

1. **Klona repot och installera beroenden:**

   ```bash
   git clone https://github.com/sara-almqvist/project_bookingplatform
   cd projekt
   npm install
   ```

2. **Skapa en `.env`-fil i projektets rotmapp:**

   ```env
   PORT=3000
   MONGO_URI=mongodb://localhost:27017/booking_app
   JWT_SECRET=din_hemliga_nyckel_här
   REDIS_URL=redis://localhost:6379
   ```

   > **Obs:** `REDIS_URL` är valfri. Om du utelämnar den eller inte har startat Redis i Docker loggas en varning och API:t hämtar data direkt från MongoDB.

3. **Starta Redis via Docker (valfritt):**

   ```bash
   docker run -d --name redis-cache -p 6379:6379 redis
   ```

4. **Starta utvecklingsservern:**
   ```bash
   npm run dev
   ```
   Servern och webbklienten nås nu på `http://localhost:3000`.

---

## API-dokumentation

### Autentisering

Skyddade rutter kräver en giltig JWT-token i HTTP-headern:

```http
Authorization: Bearer <din_jwt_token>
```

---

### Rutter i översikt

| Metod    | Rutt             | Behörighet       | Beskrivning                                                        |
| :------- | :--------------- | :--------------- | :----------------------------------------------------------------- |
| `POST`   | `/auth/register` | Publik           | Registrera en ny användare                                         |
| `POST`   | `/auth/login`    | Publik           | Logga in och få en JWT-token                                       |
| `GET`    | `/rooms`         | Inloggad         | Hämta lista över tillgängliga rum (från Redis-cache eller MongoDB) |
| `POST`   | `/rooms`         | Admin            | Skapa ett nytt rum (rensar Redis-cache)                            |
| `PUT`    | `/rooms/:id`     | Admin            | Uppdatera ett rum (rensar Redis-cache)                             |
| `DELETE` | `/rooms/:id`     | Admin            | Ta bort ett rum (rensar Redis-cache)                               |
| `GET`    | `/bookings`      | Inloggad         | Hämta bokningar (egna för `user`, alla för `admin`)                |
| `POST`   | `/bookings`      | Inloggad         | Skapa en ny bokning                                                |
| `PUT`    | `/bookings/:id`  | Inloggad / Admin | Uppdatera en bokning                                               |
| `DELETE` | `/bookings/:id`  | Inloggad / Admin | Ta bort en bokning                                                 |
| `GET`    | `/users`         | Admin            | Hämta alla användare och deras bokningar                           |
| `DELETE` | `/users/:id`     | Admin            | Ta bort en användare                                               |

---

### Detaljerade exempel

#### 1. Registrera användare

- **Rutt:** `POST /auth/register`
- **Request Body:**
  ```json
  {
    "username": "Test",
    "password": "mittLosenord123!"
  }
  ```
- **Svar (`201 Created`):**
  ```json
  {
    "message": "Användare skapad",
    "token": "eyJhbGciOiJIUzI1NiIsIn....",
    "user": {
      "id": "6b1552784d196b618853400a",
      "username": "Test",
      "role": "user"
    }
  }
  ```
- **Felkoder**\
  400 om det är ett annat format än text eller ett tomt värde för username och password.\
  400 om lösenordet inte uppfyller uppställda lösenordskrav\
  409 om användarnamnet är upptaget

#### 2. Logga in

- **Rutt:** `POST /auth/login`
- **Request Body:**
  ```json
  {
    "username": "Test",
    "password": "mittLosenord123"
  }
  ```
- **Svar (`200 OK`):**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
  ```
- **Felkoder**\
  400 om det är ett annat format än text eller ett tomt värde för username och password.\
  401 om det är fel användarnamn eller lösenord

#### 3. Skapa ett rum (Admin)

- **Rutt:** `POST /rooms`
- **Headers:** `Authorization: Bearer <admin_token>`
- **Request Body:**
  ```json
  {
    "name": "Minken",
    "capacity": 3,
    "type": "workspace"
  }
  ```
- **Svar (`201 Created`):**

  ````json{
    "message": "Rum skapat",
    "room": {
        "id": "6b1d4d9d4102eeb6ab74aecf",
        "name": "Minken",
        "capacity": 3,
        "type": "workspace"
    }
  }```

  ````

- **Felkoder**\
  401 om JWT-token saknas eller är ogiltigt\
  403 om obehörig\
  400 om något fält inte är korrekt ifyllt (saknas eller fel format)\
  409 om rumsnamnet är upptaget

#### 4. Uppdatera ett rum (Admin)

- **Rutt:** `PUT /rooms/:id`
- **Headers:** `Authorization: Bearer <admin_token>`
- **Request Body:**
  ```json
  {
    "name": "Minken",
    "capacity": 4,
    "type": "workspace"
  }
  ```
- **Svar (`200 OK`):**

  ````json{
    "message": "Rummet har uppdaterats",
    "room": {
        "id": "6b1d4d9d4102eeb6ab74aecf",
        "name": "Minken",
        "capacity": 4,
        "type": "workspace"
    }
  }```

  ````

- **Felkoder**\
  401 om JWT-token saknas eller är ogiltigt\
  403 om obehörig\
  400 om något fält inte är korrekt ifyllt eller ogiltigt rums-ID.\
  404 om rummet inte hittas

#### 5. Ta bort ett rum (Admin)

- **Rutt:** `DELETE /rooms/:id`
- **Headers:** `Authorization: Bearer <admin_token>`
- **Request Body:**
  ```json
  {
    "name": "Minken",
    "capacity": 4,
    "type": "workspace"
  }
  ```
- **Svar (`200 OK`):**

  ````json{
    "message": "Rummet har tagits bort",
    "room": {
        "id": "6b1d4d9d4102eeb6ab74aecf",
        "name": "Minken",
        "capacity": 4,
        "type": "workspace"
    }
  }```

  ````

- **Felkoder**\
  401 om JWT-token saknas eller är ogiltigt\
  403 om obehörig\
  404 om rummet inte hittas

#### 6. Skapa en bokning

- **Rutt:** `POST /bookings`
- **Headers:** `Authorization: Bearer <token>`
- **Request Body:**
  ```json
  {
    "roomId": "6b154e00c0ec51b0824f9c10",
    "startTime": "2026-12-15T14:00:00.000Z",
    "endTime": "2026-12-15T16:00:00.000Z"
  }
  ```
- **Svar (`201 Created`):**
  ```json
  {
    "message": "Bokning skapad",
    "booking": {
      "_id": "6b1c10cf8332475ac320dde4",
      "roomId": "6b154e00c0ec51b0824f9c10",
      "userId": "6b1552784d196b618853400a",
      "startTime": "2026-12-15T14:00:00.000Z",
      "endTime": "2026-12-15T16:00:00.000Z"
    }
  }
  ```
- **Felkoder:**\
  401 om JWT-token saknas eller är ogiltigt\
  403 om obehörig\
  400 om något fält inte är korrekt ifyllt (t ex sluttid före starttid) eller ogiltigt rums-ID.\
  404 om rummet inte finns.\
  409 om rummet redan är bokat under den valda tiden.

#### 7. Hämta och filtrera bokningar

- **Rutt:** `GET /bookings`
- **Headers:** `Authorization: Bearer <token>`
- **Valfria query-parametrar:**
  - `?upcoming=true` – Visar enbart bokningar vars sluttid ännu inte passerat.
  - `?roomId=<ObjectId>` – Filtrerar bokningar på ett specifikt rum.
  - `?userId=<ObjectId>` – _(Endast Admin)_ Filtrerar bokningar på en specifik användare.
  - `?page=1&limit=50` – Paginering av resultat.
- **Exempelanrop:** `GET /bookings?roomId=6b154e00c0ec51b0824f9c10&upcoming=true`
- **Svar (`200 OK`):**
  ```json
  {
    "page": 1,
    "limit": 50,
    "bookings": [
      {
        "_id": "6b1c10cf8332475ac320dde4",
        "roomId": {
          "_id": "6b154e00c0ec51b0824f9c10",
          "name": "Grodan"
        },
        "userId": {
          "_id": "6b1552784d196b618853400a",
          "username": "Nils"
        },
        "startTime": "2026-12-15T14:00:00.000Z",
        "endTime": "2026-12-15T16:00:00.000Z"
      }
    ]
  }
  ```

---

## Realtidshändelser (Socket.IO)

Klienter ansluter mot `http://localhost:3000` (med valfri `auth: { token }` i handskakningen) och kan lyssna på följande händelser som skickas ut från servern:

- `booking:created` – Skickas när en ny bokning har skapats. Innehåller `{ message, booking }`.
- `booking:updated` – Skickas när en befintlig bokning har ändrats. Innehåller `{ message, booking }`.
- `booking:deleted` – Skickas när en befintlig bokning har raderats. Innehåller `{ message, booking }`.

---

## API-tester med Postman

I mappen `postman/` finns en färdig Postman Collection med automatiserade tester för autentisering, behörigheter och bokningsflöden.

1. Öppna Postman och klicka på **Import**.
2. Välj filen `postman/rumsbokning.postman_collection.json`.
3. Fyll i lösenord i inloggningstegen.
4. Klicka på de tre prickarna bredvid mappen Testflöde och välj **Run** för att köra hela testflödet automatiskt.
