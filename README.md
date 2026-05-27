# WhatsReal Mobile API

A REST API for managing WhatsReal Mobile users and phone plans, built with **Express.js** + **TypeScript**.

---

## Setup

> Place your `db.json` file in the project root (alongside `package.json`) before running.

```bash
npm install
npm run dev       # development (ts-node)
npm run build     # compile to /dist
npm start         # run compiled output
npm test          # run all tests
npm run test:coverage  # with coverage report
```

> **Node ≥ 18** required.

---

## Project Structure

```
src/
├── app.ts              # Express app (no listen call — importable by tests)
├── index.ts            # Entry point (binds to port)
├── db.ts               # In-memory data store seeded from db.json data
├── types/index.ts      # Shared TypeScript types
├── middleware/
│   └── validation.ts   # Request body validation
└── routes/
    ├── users.ts         # /api/users routes
    └── plans.ts         # /api/plans routes
tests/
├── health.test.ts
├── users.test.ts
└── plans.test.ts
```

---

## API Reference

### Health

| Method | Path      | Description  |
| ------ | --------- | ------------ |
| GET    | `/health` | Health check |

---

### Users — `/api/users`

| Method | Path             | Description                            |
| ------ | ---------------- | -------------------------------------- |
| GET    | `/api/users`     | List all users (filterable, paginated) |
| GET    | `/api/users/:id` | Get a single user by ID                |
| POST   | `/api/users`     | Create a new user                      |
| PUT    | `/api/users/:id` | Update user fields (name/email/age)    |
| DELETE | `/api/users/:id` | Delete a user                          |

#### Query Parameters — `GET /api/users`

| Param  | Type   | Description                                                 |
| ------ | ------ | ----------------------------------------------------------- |
| plan   | string | Filter by plan type: `lite`, `basic`, `premium`, `ultimate` |
| status | string | Filter by plan status: `active`, `inactive`                 |
| page   | number | Page number (default: 1)                                    |
| limit  | number | Results per page, max 100 (default: 10)                     |

**Example:**

```
GET /api/users?plan=premium&status=active&page=1&limit=5
```

#### POST /api/users — Request Body

```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "age": 27,
  "plan": {
    "type": "basic",
    "status": "active",
    "description": "The Basics Package",
    "features": {
      "conferenceCalling": true,
      "callWaiting": false,
      "voicemail": true
    }
  }
}
```

---

### Plans — `/api/plans`

| Method | Path                               | Description                           |
| ------ | ---------------------------------- | ------------------------------------- |
| GET    | `/api/plans`                       | Plan-type summary with user counts    |
| GET    | `/api/plans/users/:id/plan`        | Get a specific user's plan            |
| PATCH  | `/api/plans/users/:id/plan`        | Partially update a user's plan        |
| PUT    | `/api/plans/users/:id/plan/status` | Quickly activate or deactivate a plan |

#### PATCH /api/plans/users/:id/plan — Request Body (all fields optional)

```json
{
  "type": "premium",
  "status": "inactive",
  "description": "The Premium Package",
  "features": {
    "callWaiting": true
  }
}
```

Features are merged — only the keys you send are updated.

#### PUT /api/plans/users/:id/plan/status — Request Body

```json
{ "status": "active" }
```

---

## Response Format

All responses follow a consistent envelope:

```json
{ "success": true, "data": { ... } }
{ "success": false, "message": "Error description" }
```

Paginated list responses include:

```json
{
  "success": true,
  "data": [...],
  "total": 10,
  "page": 1,
  "limit": 10
}
```

---

## Data Notes

One issue was found in the original `db.json` and corrected.

1. **Syntax error** — Casey Daniels' entry was missing a comma after `"type": "basic"`.
