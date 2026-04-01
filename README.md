# TaskFlow Technical Exercise

Full-stack task manager built with Node.js + Express + React + Context API.

## Stack

- Backend: Express, SQLite (better-sqlite3), JWT auth, Zod validation
- Frontend: React + TypeScript + Material UI + React Router

## Run Locally

### 1) Backend (localhost:3001)

```bash
cd backend
npm install
npm run start
```

Dev mode:

```bash
npm run dev
```

### 2) Frontend (localhost:3000)

```bash
cd frontend
npm install
npm run dev
```

## Seeded Admin Account

- email: admin@taskflow.local
- password: Admin123

You can also register regular users via `/auth/signup` or the login page signup tab.

## API Summary

- `POST /auth/signup` Public
- `POST /auth/login` Public
- `GET /auth/me` User
- `GET /tasks` User
- `POST /tasks` User
- `GET /tasks/:id` User
- `PUT /tasks/:id` User
- `DELETE /tasks/:id` User/Admin (RBAC enforced)
- `GET /users` User (helper endpoint for assignee picker)

`GET /tasks` supports:

- `page`, `limit`
- `status`, `priority`, `assignedTo`
- `sortBy`, `order`
- `search`

## Validation & Errors

- Validation failures return `422`
- Error shape is consistent:

```json
{ "error": "Validation failed", "fields": { "field": "message" } }
```

All unknown body/query fields are rejected by strict schemas.

## Notes

- Password hashing uses bcrypt with 12 rounds.
- JWT expiry is 8h.
- Non-admin users can access only tasks they created or are assigned to.
- Admin users have full access.
