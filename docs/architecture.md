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

Record these decisions before editing code.

- Presentation tier decision: Keep route-level views and reusable UI in the React frontend, using the shared API client for relative `/api` requests. Preserve accessible loading, empty, and error states.
- Logic tier decision: Keep Express routes thin and put validation and business rules in service functions. Return deliberate 4xx responses for invalid or missing records; do not let malformed IDs become 500 errors.
- Data tier decision: Enforce required fields and sensible defaults in Mongoose schemas. Keep seed data idempotent with upserts, preserve unrelated records, and reconcile demo-user team membership when a fixture moves.
- Activity tracking approach: Validate the activity type, positive minutes, and well-formed IDs for an existing user and team. Store their references, compute points as minutes, and set `occurredAt` when creating the activity.
- Team management approach: Require a non-empty name, preserve the submitted name and mascot, and default members to an empty array when omitted.
- Leaderboard approach: Sum activity points by team, order totals descending with a deterministic name tie-break, and assign ranks starting at 1.
- Workout suggestions approach: Find users by email; return a 4xx when no user matches. Prefer workouts aligned with the user's fitness goal, then recent activity, and include a concise reason for the first suggestion.

## Test plan

Run focused tests first, then builds. A failing test identifies a contract or behavior regression in the named tier; a build failure indicates a TypeScript or bundling issue.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — checks schema validation/defaults and repeatable seeding without deleting unrelated data.
- API command: `npm run test:api --prefix octofit-tracker/backend` — checks activity/team creation and validation, leaderboard ordering, and personalized workout suggestions including unknown users.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — checks rendered API data, accessible loading/empty/error states, and workout-suggestion requests.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — checks backend TypeScript types.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — checks frontend TypeScript types and the Vite production bundle.

