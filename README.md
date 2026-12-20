# LastMan

LastMan is a MERN-based platform for finding players for pickup sports matches.

## Project layout

```text
LastMan/
├── frontend/                 # React, Vite, Tailwind client
│   └── src/
│       ├── components/       # Shared UI components
│       ├── context/          # React providers and state
│       ├── hooks/            # Reusable client hooks
│       ├── layouts/          # Page layouts
│       ├── pages/            # Route-level views
│       └── services/         # API and socket clients
├── backend/                  # Express API and Socket.IO server
│   └── src/
│       ├── config/           # Environment and database setup
│       ├── controllers/      # HTTP request/response handling
│       ├── middleware/       # Authentication, validation, errors
│       ├── models/           # Mongoose schemas
│       ├── routes/           # Express route declarations
│       ├── services/         # Business logic and database operations
│       ├── sockets/          # Socket.IO handlers and events
│       └── validators/       # Zod request schemas
└── package.json              # Shared development scripts
```

## Dependencies

- **Frontend runtime:** React, React DOM, React Router, Socket.IO Client
- **Frontend tooling:** Vite, Tailwind CSS, PostCSS, Autoprefixer, TypeScript types
- **Backend runtime:** Express, Mongoose, Socket.IO, Zod, bcryptjs, jsonwebtoken, dotenv, CORS
- **Backend development:** Nodemon
- **Testing (planned):** Jest, Supertest, and a MongoDB test strategy
- **Root development:** concurrently

Install dependencies from the repository root with `npm install`, then run `npm run dev`. Each app also has its own `npm install` if working on it independently.

Copy `backend/.env.example` to `backend/.env` and set local values before starting the API. Never commit secrets.

This is scaffolding only. Feature work will be implemented incrementally, with database operations kept in services, validation at request boundaries, centralized error handling, and socket events emitted only after successful writes.
