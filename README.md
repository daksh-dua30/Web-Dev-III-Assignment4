# Secure Connect and Communication Platform

**Web Dev III — Lab 4 (Unit 4)**

A modular Node.js + Express backend with `bcrypt` password hashing, stateless JWT authentication (`jsonwebtoken`), Role-Based Access Control (RBAC), MongoDB/Mongoose persistence for secure personal notes, Node.js `EventEmitter` domain events, and real-time room chat powered by Socket.IO.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB + Mongoose
- **Authentication & Security:** `bcrypt`, `jsonwebtoken`, `dotenv`
- **Real-Time & Events:** `socket.io`, Node.js built-in `events` (`EventEmitter`)

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── server.js
└── src
    ├── app.js
    ├── config
    │   ├── db.js
    │   └── env.js
    ├── controllers
    │   ├── authController.js
    │   └── noteController.js
    ├── events
    │   └── appEvents.js
    ├── middleware
    │   ├── authMiddleware.js
    │   ├── errorHandler.js
    │   └── roleMiddleware.js
    ├── models
    │   ├── Note.js
    │   └── User.js
    ├── routes
    │   ├── authRoutes.js
    │   └── noteRoutes.js
    └── sockets
        └── chatSocket.js
```

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` from `.env.example` and set your MongoDB URI and JWT secret:
   ```bash
   cp .env.example .env
   ```

3. Ensure MongoDB is running locally (or point `MONGODB_URI` to MongoDB Atlas), then start the server:
   ```bash
   node server.js
   ```
   Expected startup output:
   ```text
   [db] Connected to MongoDB
   [server] listening on http://localhost:5000
   ```

## REST API Endpoints

### Authentication & Users (`/api/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Register user (`username`, `email`, `password`, optional `role`) |
| `POST` | `/api/auth/login` | Public | Authenticate user, set `token` cookie, return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current user's profile |
| `GET` | `/api/auth/users` | Admin only | List all registered users |

### Secure Notes (`/api/notes`)

All `/api/notes` routes require a valid JWT via `Authorization: Bearer <token>`, `token` / `x-access-token` header, or `Cookie: token=<jwt>`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/notes` | Authenticated | Create a new note (`title`, `content`) |
| `GET` | `/api/notes` | Authenticated | List all notes owned by the current user |
| `GET` | `/api/notes/all` | Admin only | List all notes across all users |
| `GET` | `/api/notes/:id` | Owner or Admin | Get a single note by ID |
| `PUT` | `/api/notes/:id` | Owner or Admin | Replace `title` and `content` of a note |
| `PATCH` | `/api/notes/:id` | Owner or Admin | Partially update `title` and/or `content` |
| `DELETE` | `/api/notes/:id` | Owner or Admin | Delete a note |

## Socket.IO Events & `EventEmitter`

### Socket.IO Events

- **Auto-on-connect:** Logs `User connected: <socketId>` and auto-joins room `general` (`<socketId> joined room general`). Optional JWT can be passed in `auth: { token }`, `Authorization: Bearer <token>`, or `Cookie: token=<jwt>`.
- **Client → Server:**
  - `joinRoom`: `{ room }` or `"roomName"`
  - `leaveRoom`: `{ room }` or `"roomName"`
  - `chatMessage`: `{ room, username, message }` or `"message"`
- **Server → Client:**
  - `joinedRoom`: `{ room }`
  - `roomNotification`: `{ room, message }`
  - `chatMessage`: `{ room, username, message, socketId, timestamp }`
  - `chatError`: `{ message }`

### Internal `EventEmitter` Events (`src/events/appEvents.js`)

- `user:registered`
- `user:loggedIn`
- `note:created`
- `note:updated`
- `note:deleted`
- `chat:connected`
- `chat:roomJoined`
- `chat:messageSent`
- `chat:disconnected`

## Verification Commands (`curl`)

### 1. Signup (`201 Created`)
```bash
curl -i -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"username":"victor","email":"victor@example.com","password":"123456"}'
```

### 2. Unauthenticated Notes Request (`403 Forbidden`)
```bash
curl -i http://localhost:5000/api/notes
```

### 3. Login & Save Cookie + Token (`200 OK`)
```bash
curl -i -c cookies.txt -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"victor@example.com","password":"123456"}'
```

### 4. Create & Read Notes (`201 Created` / `200 OK`)
```bash
# Using saved cookie:
curl -i -b cookies.txt -X POST http://localhost:5000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"My First Note","content":"This is my first note of web dev -III"}'

curl -i -b cookies.txt http://localhost:5000/api/notes

# Or using Authorization Bearer header:
curl -i http://localhost:5000/api/notes \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

### 5. Real-Time Socket.IO Chat Test
Run a quick Node.js client test (using `socket.io-client` or in a separate terminal):
```bash
node -e "
const { io } = require('socket.io-client');
const s1 = io('http://localhost:5000');
const s2 = io('http://localhost:5000');
s1.on('chatMessage', (msg) => console.log('s1 received:', msg));
s2.on('connect', () => {
  s1.emit('chatMessage', { room: 'general', username: 'Aditi', message: 'Hey team, backend is ready' });
  setTimeout(() => s2.emit('chatMessage', { room: 'general', username: 'Rohan', message: 'Testing chat now...' }), 200);
  setTimeout(() => process.exit(0), 600);
});
"
```
