# CourseNest
CourseNest is a learning management system for programming courses: instructors run courses with modules, assignments, quizzes and coding exercises; students hand in work and follow their grades and deadlines. It started as a team project for UTSC CSCC01 (Software Engineering); this repository keeps its original name, LMS.

## Features
- **Courses and modules:** instructors create courses (draft, published, archived; public or private) and organise them into modules they can reorder. Students join public courses and can leave a course.
- **Files:** course material, submissions and feedback files are stored in MongoDB (GridFS) and served only to course members.
- **Announcements** posted, edited and deleted by the instructor or a TA.
- **Assignments:** due dates with a time of day, file and comment submissions with resubmission until graded, late work accepted and flagged, grading with mark, feedback and feedback files, and per-assignment grade release (students see the mark only once it is released).
- **Gradebook:** students x graded items with weighted totals (current grade and final so far), CSV export, a weight chart with the unallocated remainder, and withdrawn students kept on record. Students see their own released grades.
- **Quizzes:** multiple-choice quizzes with an optional time limit, one auto-marked attempt, answers revealed after the due date or release; results count in the gradebook.
- **Coding exercises** (JavaScript, Python, Java): starter code and hidden tests uploaded by the instructor, and an in-browser editor. "Run" executes the code with the hidden tests on a self-hosted [Piston](https://github.com/engineer-man/piston) runner behind the API (10 runs a minute per user). They do not count toward grades.
- **Documents:** one collaborative course document per course (real-time editing over Socket.IO) and private study notes per member and course.
- **TAs:** the instructor adds students and TAs by email; TAs grade, release marks and manage announcements, and see only the tabs they can use.
- **Deadlines:** a `/dashboard` with everything due in the next 14 days across your courses (plus overdue work from the last week), and each course's next deadlines beside its pages.
- **Accounts:** email and password sign-up, profiles with a picture, and "Continue with Google" when the server is configured for it.

Stack: Next.js 15, React 19, TypeScript and Tailwind CSS (client); Express 5, Mongoose and Socket.IO (server); MongoDB.

## Running locally

### With Docker (recommended)
Requires Docker. No accounts or `.env` files needed.
```sh
git clone git@github.com:Onopchenko-Mark/LMS.git
cd LMS
docker compose up --build
```
Open http://localhost:3000. The API runs on http://localhost:8080 and MongoDB on localhost:27017 (data is kept in the `mongo-data` volume).

### Without Docker
Requires Node.js 22+ (CI and the Docker images use 24) and a MongoDB instance (for example `docker compose up -d mongo`).
```sh
cp server/.env.example server/.env   # set SESSION_SECRET
cp client/.env.example client/.env
(cd server && npm install && npm run dev)   # terminal 1: API on :8080
(cd client && npm install && npm run dev)   # terminal 2: UI on :3000
```
The server exits with a clear message if a required variable is missing.

### Google login (optional)
"Continue with Google" appears only when the server has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
Create a "Web application" OAuth client in Google Cloud Console, add `http://localhost:8080/api/auth/google/callback` as an authorized redirect URI, and set:

| Variable | Meaning |
| --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | The OAuth client's credentials |
| `SERVER_PUBLIC_URL` | Public URL of the API for the callback (default `http://localhost:<SERVER_PORT>`) |

Put them in `server/.env`, or export `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` before `docker compose up` (the compose file passes those two through).
A verified Google email that matches an existing account signs in to that account. Signup does not verify emails, so linking also signs that account out everywhere else; whoever registered the address may still know its password, which the owner can change in their profile. New users get a username from their email, which they can change in their profile, and can set a password there later.

### Code runner (optional)
Exercise runs go through the API to a self-hosted Piston (`PISTON_URL`). Without it, "Run" answers "Code runner is not configured" (no `PISTON_URL`) or "Code runner unavailable" (Piston not reachable). Piston's sandbox needs x86-64 Linux with privileged containers: on Apple-silicon Macs it starts under emulation but cannot execute code, so CI (the `runner` job) is where runs are verified.
```sh
docker compose --profile runner up --build             # adds the piston service (API on localhost:2000)
docker compose exec backend npm run runner:install     # once: installs Node 20, Python 3.12 and Java 15 into a volume
```
Without Docker for the API, start only Piston with `docker compose --profile runner up -d piston`, set `PISTON_URL=http://localhost:2000` in `server/.env` and run `cd server && npm run runner:install`.

### Upgrading an existing database
Assignment due dates used to be stored as `YYYY-MM-DD` strings. Convert them to dates once (it is safe to run again):
```sh
cd server && npm run migrate:due-dates               # without Docker
docker compose exec backend npm run migrate:due-dates # with Docker
```
Course documents now record their course and kind (personal notes were added beside them). Backfill them once (also safe to run again):
```sh
cd server && npm run migrate:documents               # without Docker
docker compose exec backend npm run migrate:documents # with Docker
```

### Tests
```sh
cd server && npm test                # Mocha; needs MongoDB and server/.env (the MONGO_URI_TEST database is dropped)
cd server && npm run test:security   # access-control and hardening regression suite
cd server && npm run test:runner     # real runs; needs a Piston at PISTON_URL with the runtimes installed
cd client && npm run lint && npm run typecheck && npm test
```
CI (`.github/workflows/ci.yml`) runs all of these (the runner tests against a Piston container), the client production build and the Docker image builds on every pull request and on `main`.

## Contributing
`main` is the only long-lived branch. Changes go through a pull request from a short-lived branch; CI must pass before merging.

## License
This is a course project, code is not for commercial use.

