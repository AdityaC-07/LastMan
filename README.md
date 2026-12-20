# LastMan

**Find your people. Fill the game. Play more.**

LastMan is a real-time pickup sports coordination platform for players and hosts organising football, cricket, and badminton games. It helps hosts fill last-minute openings and gives nearby players a way to discover and join available matches.

For example, if two players drop out of a 7 PM football game in Andheri, the host can post its location, time, skill level, price, and open slots. Players can find the match, join while space is available, and see participant updates live.

## Features and Functionality

### Authentication and profiles

- Register and log in with email and password.
- Passwords are hashed with bcryptjs; the model excludes `passwordHash` from normal queries.
- JWT authentication protects profile and match write operations.
- User profiles include name, email, area, and preferred sports.

### Match management

- Create matches for football, cricket, or badminton with a venue, area, start time, total slots, price, skill level, and description.
- Discover upcoming open matches and filter by sport, area, skill level, and status. Results are sorted by start time.
- Get match details, join, or leave a match.
- Hosts can edit match fields and cancel their matches.
- The backend rejects duplicate participation, host self-joining, past match times, and joining a full or cancelled match.
- Join writes use a conditional MongoDB update to enforce capacity and avoid duplicate participants under concurrent requests.
- Socket.IO broadcasts match state after successful participant joins/leaves, host edits, and cancellations.

### Frontend experience

- Responsive React pages for landing, login, registration, match discovery, match details, match creation, and user profile.
- Match detail pages subscribe to authenticated Socket.IO updates and refresh after reconnect.
- The profile currently displays user fields returned by the API; profile editing and match history are not implemented.

## Technologies Used

Versions below are the declared semver ranges from package manifests; lockfiles contain the resolved versions.

| Area | Technologies |
| --- | --- |
| Frontend | React `^19.1.1`, React DOM `^19.1.1`, React Router `^7.8.2` |
| Frontend styling/build | Tailwind CSS `^4.1.13`, Vite `^7.1.5`, `@vitejs/plugin-react` `^5.0.2` |
| Backend | Node.js (ES modules), Express `^5.1.0` |
| Database | MongoDB, Mongoose `^8.18.0` |
| Authentication/security | `jsonwebtoken` `^9.0.2`, `bcryptjs` `^3.0.2`, CORS `^2.8.5` |
| Real-time | Socket.IO `^4.8.1`, Socket.IO Client `^4.8.1` (frontend); backend tests declare client `^4.8.4` |
| Validation/config | Zod `^4.1.5`, dotenv `^16.6.1` |
| Testing | Node built-in test runner, Supertest `^7.3.2`, mongodb-memory-server `^10.2.0` |
| Development | Nodemon `^3.1.10`, concurrently `^9.2.1` |

## Application Architecture

The frontend is a Vite React single-page application. `App.jsx` defines public and protected routes, `AuthContext` persists the JWT in browser local storage and loads the current profile, and `services/api.js` centralises JSON requests and bearer-token headers. Match detail pages use the Socket.IO client to join their match room.

The backend uses modular Express routes, controllers, services, Mongoose models, Zod validators, middleware, and Socket.IO handlers. Controllers handle HTTP request/response work; services own match database operations. Express validation middleware validates request bodies, route IDs and match query parameters. Central error middleware maps validation, duplicate key, and application errors into JSON responses.

Registration and login return `{ user, token }`. The frontend sends the token in `Authorization: Bearer <token>` for protected REST endpoints. Socket connections pass the same token as `handshake.auth.token`; the server verifies it with `JWT_SECRET` before accepting the connection. Authenticated clients can join `match:{matchId}` rooms after the server confirms the ID and match exist.

```mermaid
flowchart LR
  U[User] --> FE[React frontend]
  FE -->|REST JSON, bearer JWT| API[Express REST API]
  API --> C[Controllers]
  C --> S[Services]
  S --> M[Mongoose models]
  M --> DB[(MongoDB)]
  FE <-->|Socket.IO, JWT-authenticated| SO[Socket.IO server]
  SO -->|match:{matchId} rooms| FE
  C -->|after successful service write| SO
```

Match join workflow:

```mermaid
sequenceDiagram
  participant P as Player
  participant R as Express route
  participant A as Auth and Zod middleware
  participant S as Match service
  participant DB as MongoDB
  participant IO as Socket.IO server
  participant Room as Match room subscribers
  P->>R: POST /api/matches/:id/join + bearer JWT
  R->>A: Verify JWT and match ID
  A-->>R: Authenticated user ID and valid ID
  R->>S: joinMatch(matchId, userId)
  S->>DB: Read host/status/participants; reject host or duplicate
  S->>DB: Conditional update if open and participant count < totalSlots
  DB-->>S: Updated match or no matching capacity
  S->>DB: Read populated match state
  S-->>R: Successful updated match
  R->>IO: Emit participant:joined with database match
  IO->>Room: Broadcast { match }
  R-->>P: HTTP 200 with { match }
```

The conditional update is the capacity guard. Failed joins do not reach the controller's event emission path, so they do not broadcast a successful participant event. Socket.IO rooms are process-local in the current setup.

## Setup and Installation

### Prerequisites

- Node.js and npm.
- A MongoDB deployment reachable by the backend (MongoDB Atlas or local MongoDB).
- Git.

### Clone and install

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd LastMan
npm install
npm install --prefix backend
npm install --prefix frontend
```

Replace `<YOUR_GITHUB_REPOSITORY_URL>` with the repository URL. Root dependencies provide the `concurrently` development command; frontend and backend dependencies are installed in their respective folders.

Create `backend/.env` from `backend/.env.example` and set environment-specific values. Keep `.env` files private; `.gitignore` excludes them.

```dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=<your-mongodb-connection-string>
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=7d
```

`MONGODB_URI` and `JWT_SECRET` are required for a working backend. `PORT`, `CLIENT_ORIGIN`, `NODE_ENV`, and `JWT_EXPIRES_IN` have code defaults or example values. The frontend API service uses relative `/api` paths by default; Vite proxies `/api` and `/socket.io` to `http://localhost:5000`. `frontend/.env.example` provides optional `VITE_API_BASE_URL` and `VITE_SOCKET_URL` placeholders, but the current client code uses the relative API path and same-origin socket URL in development.

## Run and Test

Start both apps from the repository root:

```bash
npm run dev
```

Or start them in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

The backend listens on `http://localhost:5000` by default; Vite serves the frontend at `http://localhost:5173`. The health endpoint is `GET http://localhost:5000/api/health` and reports the database connection state.

Run backend tests and build the frontend with:

```bash
npm test --prefix backend
npm run build --prefix frontend
```

The backend test script uses Node's built-in test runner and MongoDB Memory Server. The recorded suite result during development was 13 passing tests across authentication, match management/concurrency, and Socket.IO integration. Production build checks were also run successfully.

### Troubleshooting

- **MongoDB connection fails:** confirm `MONGODB_URI`, Atlas network access/IP allow-list, database-user permissions, and outbound connectivity. The server does not listen until MongoDB connects.
- **Missing environment variables:** set `MONGODB_URI` and a private `JWT_SECRET` in `backend/.env`; never commit the file.
- **Port is occupied:** set a different backend `PORT` and update the Vite proxy target in `frontend/vite.config.js` to match.
- **Frontend cannot reach API:** start the backend, check the Vite proxy target and confirm the backend's `CLIENT_ORIGIN` matches the frontend origin.

## Screenshots and Demonstration

### Landing page

![LastMan landing page, concept 1](screenshots/landing_page-1.png)

![LastMan landing page, concept 2](screenshots/landing_page-2.png)

![LastMan landing page, concept 3](screenshots/landing_page-3.png)

### Account registration

![Create a LastMan account](screenshots/create-account.png)

### Match discovery

![Available games](screenshots/available-games.png)

### Host a match

![Host games](screenshots/host-games.png)

### Match details

![Match details](screenshots/view-game.png)

### User profile

![LastMan user profile](screenshots/profile.png)

Deployment and demonstration links have not been provided yet:

- Live application: `<ADD_DEPLOYED_APPLICATION_URL>`
- Demonstration video: `<ADD_DEMONSTRATION_VIDEO_URL>`

## AI Development Experience — Code0 and OpenAI Codex

Code0 utilized OpenAI Codex for the development work on LastMan. OpenAI Codex assisted with inspecting the repository, implementing frontend components and backend APIs, connecting MongoDB through Mongoose, debugging/refactoring, and writing and running automated tests. Code0 was the tool used to utilize OpenAI Codex; the work is not attributed to Code0 as an independent coding model.

AI-assisted changes were reviewed against the actual source and API contracts and verified with builds or tests where those checks were run. AI output was not treated as automatically correct.

## Specific AI-Assisted Development Activities

These activities describe Codex-assisted work carried out through Code0, not independent Code0 model output.

1. **Authentication and user profiles**
   - **Task:** Add registration, login, JWT protection, and a safe current-profile endpoint.
   - **AI assistance:** Codex assisted with the modular model, service, controller, route, validation, and middleware implementation.
   - **Independent verification:** The backend suite includes registration/password-hash, login/invalid-credentials, protected-profile, and request-validation tests.
   - **Outcome:** Auth endpoints return a user and token without exposing `passwordHash` in profile responses.
2. **Match management and concurrent joining**
   - **Task:** Create discovery and host management endpoints plus join/leave behavior that avoids duplicate participation and overbooking.
   - **AI assistance:** Codex assisted with the Match model, request validation, services, routes, controllers, and concurrency tests.
   - **Independent verification:** Tests cover create/list, join/leave, duplicate joins, full capacity, host authorization, and concurrent join attempts.
   - **Outcome:** Join uses a MongoDB conditional update that only adds a participant while the match is open and has capacity.
3. **Socket.IO match updates**
   - **Task:** Authenticate socket connections, validate room subscriptions, and broadcast successful match changes.
   - **AI assistance:** Codex assisted with Socket.IO setup and event wiring after REST service writes.
   - **Independent verification:** Socket integration tests use Socket.IO clients and verify authenticated connection, invalid JWT rejection, room operations, participant events, cancellation, and no event after a failed join.
   - **Outcome:** Clients in `match:{matchId}` receive `participant:joined`, `participant:left`, `match:updated`, and `match:cancelled` payloads containing `{ match }`.
4. **React frontend integration and visual refinement**
   - **Task:** Build routed landing, auth, discovery, match, creation, and profile pages against the existing API and Socket.IO contracts.
   - **AI assistance:** Codex assisted with reusable components, auth context, API calls, responsive styling, and live match detail updates.
   - **Independent verification:** The frontend production build was run successfully after implementation and UI refinements.
   - **Outcome:** The frontend has real API-backed match content and responsive pages; unsupported profile history and editing were left out.

## API Reference

Protected REST endpoints require `Authorization: Bearer <JWT>`. Registration and login are public. Match list and detail reads are public; create, join, leave, edit, and cancel require authentication. Edit and cancel additionally require the authenticated user to be the match host.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and database connection status |
| `POST` | `/api/auth/register` | Public | Register; returns `{ user, token }` |
| `POST` | `/api/auth/login` | Public | Login; returns `{ user, token }` |
| `GET` | `/api/auth/me` | JWT | Return authenticated profile without password hash |
| `POST` | `/api/matches` | JWT | Create a match |
| `GET` | `/api/matches` | Public | List upcoming open matches by default; filters: `sport`, `area`, `skillLevel`, `status`, `sortBy=soonest` |
| `GET` | `/api/matches/:id` | Public | Return match details |
| `PATCH` | `/api/matches/:id` | JWT, host | Update validated match fields |
| `DELETE` | `/api/matches/:id` | JWT, host | Cancel match (sets status to `cancelled`) |
| `POST` | `/api/matches/:id/join` | JWT | Join an open match with capacity |
| `POST` | `/api/matches/:id/leave` | JWT | Leave a match the user joined |

Successful match responses use `{ "match": ... }`; the list endpoint uses `{ "matches": [...] }`. Socket room operations use `match:join-room` and `match:leave-room` with `{ "matchId": "..." }` and acknowledge `{ ok, matchId }` or `{ ok: false, error }`. Match event names are `participant:joined`, `participant:left`, `match:updated`, and `match:cancelled`; each event payload is `{ "match": <updated match> }`.

## Known Limitations and Future Improvements

- No hosted deployment or demonstration video URL is configured in this repository.
- Screenshots have not been added.
- User profile editing, profile images, hosted/joined match history, attendance, reporting, chat, and reliability scoring are not implemented.
- Socket.IO rooms are in-memory per backend process; multi-instance deployment would need a shared adapter.
- The frontend create/edit experience uses venue-name and area text fields; Google Places/location lookup is not implemented.
- Tests use MongoDB Memory Server; a separate Atlas connectivity check requires private environment configuration.

## Project Structure

```text
LastMan/
├── frontend/
│   ├── src/
│   │   ├── components/       # Navigation, fields, cards, loading/error states
│   │   ├── context/          # Authentication context
│   │   ├── pages/            # Landing, auth, discovery, match, profile pages
│   │   ├── services/         # Centralised API client
│   │   ├── App.jsx
│   │   └── styles.css
│   ├── index.html
│   └── vite.config.js
├── backend/
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── controllers/      # HTTP handlers
│   │   ├── middleware/       # Auth, validation, error handling
│   │   ├── models/           # User and Match schemas
│   │   ├── routes/           # Auth and match routes
│   │   ├── services/         # Authentication and match operations
│   │   ├── sockets/          # Socket.IO authentication and rooms
│   │   └── validators/       # Zod schemas
│   └── tests/                # Auth, match, and socket tests
├── package.json              # Root development scripts
└── README.md
```

## License

No license has been specified in the repository.

## Conclusion

LastMan demonstrates a modular MERN application with JWT-based authentication, validated REST APIs, Mongoose persistence, capacity-safe match joining, automated backend integration tests, and authenticated Socket.IO updates.
