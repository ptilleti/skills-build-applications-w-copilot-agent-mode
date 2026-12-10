# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Keep presentation, logic, and persistence responsibilities separate. Use the existing React/Vite client, Express API, and Mongoose data layer without adding authentication.

- Presentation tier decision: Use one shared API client for relative `/api` requests and keep page components responsible for accessible loading, empty, error, and success states.
- Logic tier decision: Keep request validation, domain behavior, and response shaping in the Express API; return deliberate 4xx responses for invalid input or missing records rather than leaking database errors.
- Data tier decision: Enforce required fields and relationships in Mongoose models, and keep seed data consistent with those schemas and the API contracts.
- Activity tracking approach: Validate that submitted user and team IDs are well-formed and refer to existing records. Persist the user, team, type, and minutes; calculate points and set `occurredAt` on the server.
- Team management approach: Reject a missing name with `400`; persist and return the submitted name and mascot along with the team's members.
- Leaderboard approach: Aggregate activity points by team, sort totals from highest to lowest, and assign ranks starting at 1.
- Workout suggestions approach: Find the user by email and use their goal or recent activity to choose and explain the first suggestion; return a deliberate 4xx response when no user matches.

## Test plan

Run the focused contract suites from the data tier upward, then build both applications:

- Data tier: `npm run test:data --prefix octofit-tracker/backend` — failures indicate model fields, validation, or relationship contracts are incomplete.
- API: `npm run test:api --prefix octofit-tracker/backend` — failures indicate endpoint validation, persistence, response shape, or domain behavior does not match the API contract.
- Frontend: `npm test --prefix octofit-tracker/frontend` — failures indicate page behavior, API integration, or accessible loading, empty, and error states do not match the presentation contract.
- Backend build: `npm run build --prefix octofit-tracker/backend` — failures indicate backend TypeScript compilation or bundling errors.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` — failures indicate frontend compilation or production-bundling errors.
