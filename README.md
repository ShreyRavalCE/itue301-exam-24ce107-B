# MediSlot Clinic Appointment Booking System

**Student:** Raval Shreykumar J. | **ID:** 24CE107 | **Batch:** B | **Set:** B  
**Repository:** `itue301-exam-24ce107-B`

---

## MongoDB Setup & Seeding

1. Create a MongoDB Atlas cluster (database name: `medislot`) or run a local MongoDB instance.
2. Copy `backend/.env.example` to `backend/.env` and fill in your values:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/medislot?retryWrites=true&w=majority
   JWT_SECRET=<your_random_jwt_secret>
   PORT=5000
   SEED_PASSWORD=<your_seed_password>
   ```
3. Seed sample doctors and users (safe to re-run):
   ```bash
   cd backend
   npm install
   npm run seed
   ```

### Demo Accounts
*(Password comes from `SEED_PASSWORD` in `backend/.env`)*
- **Doctor:** `doctor@medislot.com` (`role: doctor`)
- **Patient 1:** `patient1@medislot.com` (`role: patient`)
- **Patient 2:** `patient2@medislot.com` (`role: patient`)

---

## Run Instructions

### Backend (`/backend`)
```bash
cd backend
npm install
npm start       # or: node server.js
```
Server runs on `http://localhost:5000`.

### Frontend (`/frontend`)
1. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`).
2. Start dev server or build:
```bash
cd frontend
npm install
npm run dev
npm run build
```

---

## REST Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role always `patient`) |
| POST | `/api/v1/auth/login` | Public | Verify credentials and issue 1h JWT (`{ id, role }`) |
| GET | `/api/v1/doctors` | Public | List all doctors (`node-cache`, `X-Cache: MISS/HIT`) |
| PATCH | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| POST | `/api/v1/appointments` | Patient | Validate input, check clash, compute fee, book & emit event |
| GET | `/api/v1/appointments/my` | Patient | List logged-in patient appointments sorted newest first |
| PATCH | `/api/v1/appointments/:id/cancel` | Owner (Patient) | Cancel a `booked` appointment (403 if not owner) |
| PATCH | `/api/v1/appointments/:id/status` | Doctor | Advance status one step (`booked → checked-in → in-consultation → completed`) |

---

## Richardson Maturity Model

MediSlot reaches **Level 2** of the Richardson Maturity Model because it exposes distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`), uses standard HTTP verbs (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement Level 3 hypermedia controls (HATEOAS links) in JSON responses.

---

## Lazy Loading Bundle Measurement (`npm run build`)

| Build Stage | Main Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
|---|---|---|
| Before (Static import of `DoctorPanel`) | `272.45 kB` (gzip: `86.21 kB`) | None (bundled in main) |
| After (`React.lazy` + `Suspense`) | `273.50 kB` (gzip: `86.64 kB`) | `0.31 kB` (gzip: `0.23 kB`) |

`DoctorPanel` is a tiny placeholder component (`0.31 kB`), so splitting it into a separate chunk caused the main bundle to grow by `1.05 kB` due to Vite's dynamic-import preload helper (`__vitePreload`) and `React.lazy` wrapper overhead, while still deferring the `/doctor` chunk download until a doctor navigates to `/doctor`.

---

## Cache Response-Time Evidence (`GET /api/v1/doctors`)

Measured via server `requestLogger` against local MongoDB (`cache.del` triggered via `PATCH /api/v1/doctors/:id` before each MISS):

| Request # | Cache MISS (`X-Cache: MISS`) | Cache HIT (`X-Cache: HIT`) |
|---|---|---|
| 1 | `2 ms` | `0 ms` |
| 2 | `2 ms` | `0 ms` |
| 3 | `4 ms` | `1 ms` |
| **Average** | **`2.67 ms`** | **`0.33 ms`** |

Serving `GET /api/v1/doctors` from in-memory `node-cache` eliminates the MongoDB `.lean()` query round-trip, reducing server processing time from an average of `2.67 ms` on cache misses to `0.33 ms` on cache hits (and avoids network latency to Atlas under morning load).

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 Express instances with local `node-cache` causes stale reads because `PATCH /doctors/:id` only invalidates the cache on the single instance handling the request; replace `node-cache` with a shared **Redis** cache. The in-process `EventEmitter` is also isolated per instance and loses pending 2-second SMS reminder jobs if a process crashes; replace it with a durable external message queue (**BullMQ** on Redis or **RabbitMQ**) consumed by background workers. Concurrent `POST /appointments` requests hitting two instances at the same instant can both pass `findOne()` before either inserts, causing a double-booking race condition; enforce uniqueness in MongoDB with a partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }` and map duplicate key `11000` to `409`. Because JWT auth is already stateless, moving cache, background jobs, and slot uniqueness out of process keeps all API instances stateless and horizontally scalable.
