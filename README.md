# CourseNest
CourseNest is a learning management system for programming courses: instructors run courses with modules, assignments, quizzes and coding exercises; students hand in work and follow their grades and deadlines. It started as a team project for UTSC CSCC01 (Software Engineering); this repository keeps its original name, LMS.

## Features
- **Courses and modules:** instructors create courses (draft, published, archived; public or private) and organise them into modules they can reorder. Students join public courses and can leave a course.
- **Files:** course material, submissions and feedback files are stored in MongoDB (GridFS) and served only to course members.
- **Limits:** so one account cannot fill the database, a user teaches at most 20 courses (10 new ones an hour), a course has at most 100 modules, each user's uploads total at most 50 MB, instructors make at most 30 uploads (module, assignment and exercise creates and file additions) per 10 minutes, and a submission holds at most 10 files and 25 MB with 30 submits per 10 minutes. Every API request but the health check also counts toward 600 per minute per client address; more answer 429.
- **Announcements** posted, edited and deleted by the instructor or a TA.
- **Assignments:** due dates with a time of day, file and comment submissions with resubmission until graded, late work accepted and flagged, grading with mark, feedback and feedback files, and per-assignment grade release (students see the mark only once it is released).
- **Gradebook:** students x graded items with weighted totals (current grade and final so far), CSV export, a weight chart with the unallocated remainder, and withdrawn students kept on record. Students see their own released grades.
- **Quizzes:** multiple-choice quizzes with an optional time limit, one auto-marked attempt, answers revealed after the due date or release; results count in the gradebook.
- **Coding exercises** (JavaScript, Python, Java): starter code and hidden tests uploaded by the instructor, and an in-browser editor. "Run" executes the code with the hidden tests on a self-hosted [Piston](https://github.com/engineer-man/piston) runner behind the API. Only demo accounts, accounts that sign in with Google (a verified email) and accounts at least 24 hours old can run code; newer accounts get 403 "New accounts can run code 24 hours after sign-up". Each user may start 10 runs a minute and 200 a day (counted from their first run). Students see only whether the tests passed; the instructor and TAs see the full output. They do not count toward grades.
- **Documents:** one collaborative course document per course, edited together in real time over Socket.IO. Images are stored in the document: up to 1 MB each and 3 MB per document.
- **TAs:** the instructor adds students and TAs by email; TAs grade, release marks and manage announcements, and see only the tabs they can use.
- **Deadlines:** a `/dashboard` with everything due in the next 14 days across your courses (plus overdue work from the last week), and each course's next deadlines beside its pages. Instructors and TAs also see what is due in the courses they run and a "To grade" list: per assignment, the submissions still waiting for a mark and how many were late.
- **Accounts:** email and password sign-up, profiles with a picture, and "Continue with Google" when the server is configured for it. Sign-in and sign-up are rate limited per client address: 100 sign-in requests, 10 failed sign-ins per account and 20 sign-ups per 15 minutes; more answer 429. Changing the email or an existing password needs the current password.

Stack: Next.js 16, React 19, TypeScript and Tailwind CSS (client); Express 5, Mongoose and Socket.IO (server); MongoDB.

## Demo
When the frontend is built with `NEXT_PUBLIC_DEMO=true`, the landing and login pages offer "Try the demo" with two shared accounts (password `coursenest-demo` for both, public by design):

| Button | Email | Role |
| --- | --- | --- |
| Instructor | `instructor@demo.coursenest.dev` | Instructor of "Intro to Programming (Demo)" |
| Student | `student@demo.coursenest.dev` | A student in it |

The course also has a TA (`ta@demo.coursenest.dev`, same password) and six classmates who cannot sign in, so the gradebook looks real: four modules with files, announcements, a released and an unreleased graded assignment (with a few submissions still to grade) and an upcoming one with early submissions, a past quiz with attempts and an upcoming one, a coding exercise per language and the shared course document. Due dates are relative to the day it is seeded. The demo instructor also teaches two small public courses the student has not joined, so Explore has courses to join. Demo accounts cannot change their username, email or password, delete or leave courses, or change a course's status (draft, published, archived) or visibility (403), so no visitor can hide the demo courses from the others; everything else works, including a profile picture. Demo accounts never see other users' email addresses: member lists, the gradebook and its CSV, submissions and quiz attempts show names only.

`npm run demo:seed` (in `server/`, on the database for `NODE_ENV`) creates the demo when there are no demo users. `npm run demo:reset` deletes everything the demo users touched (the courses they teach with all their content, their submissions, quiz attempts, memberships in other courses, sessions and profile pictures, then the users) and seeds again. Demo data is found by the users' `demo` flag: the courses demo users teach are deleted with everything in them (including other users' work there); outside those courses only the demo users' own records are removed. The demo course is private, so other users cannot join it from Explore; anyone can join the two public demo courses, and what they do there is deleted with them at the next reset. Production runs the reset every night (see [Demo accounts](#demo-accounts) below). With the Docker dev stack:
```sh
NEXT_PUBLIC_DEMO=true docker compose up -d --build   # the landing and login pages show "Try the demo"
docker compose exec backend npm run demo:seed        # or demo:reset to start over
```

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
Requires Node.js 24+ (`.nvmrc`; CI and the Docker images use it) and a MongoDB instance (for example `docker compose up -d mongo`).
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
A verified Google email that matches an existing account signs in to that account. Signup does not verify emails, so linking removes the account's password and signs it out everywhere else: whoever registered the address can no longer sign in, and the owner can set a new password in their profile. New users get a username from their email, which they can change in their profile, and can set a password there later. An account linked to Google keeps its Google email: the profile cannot change it.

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
Each course has one shared document that records its course, and private notes no longer exist. This backfills older course documents and **permanently deletes every stored private note**. Run it once (it is safe to run again):
```sh
cd server && npm run migrate:documents               # without Docker
docker compose exec backend npm run migrate:documents # with Docker
```
Usernames are unique, enforced by a database index that cannot be built while two accounts share a name. This renames every duplicate but the oldest account (`name` becomes `name1`, `name2`, ...) and builds the index. Run it once (it is safe to run again):
```sh
cd server && npm run migrate:usernames               # without Docker
docker compose exec backend npm run migrate:usernames # with Docker
```
Titles are now unique in the database: course titles per instructor, and module, assignment and exercise titles per course. Rename existing duplicates (the oldest keeps its title, the others get a ` (2)`, ` (3)` ... suffix) and build the indexes once (it is safe to run again):
```sh
cd server && npm run migrate:titles               # without Docker
docker compose exec backend npm run migrate:titles # with Docker
```

### Tests
```sh
cd server && npm test                # Mocha; needs MongoDB and server/.env (the MONGO_URI_TEST database is dropped)
cd server && npm run test:security   # access-control and hardening regression suite
cd server && npm run test:runner     # real runs; needs a Piston at PISTON_URL with the runtimes installed
cd client && npm run lint && npm run typecheck && npm test
```
CI (`.github/workflows/ci.yml`) runs all of these (the runner tests against a Piston container), `npm audit --omit=dev --audit-level=high` for the server and client (a new high advisory in a production dependency blocks releases until it is fixed), the client production build and the Docker image builds on every pull request, and again on every push to `main` as the first step of a release. Dependabot (`.github/dependabot.yml`) proposes npm, Docker base image and action updates weekly.

#### Smoke tests
`e2e/` holds read-only Playwright smoke tests for a running deployment: the API health check, the landing page, and signing in to the demo student (dashboard, course) and instructor (gradebook). They never change data, so they are safe against production; the demo tests are skipped when `/login` has no demo buttons (`NEXT_PUBLIC_DEMO=false`). Against a local stack built with `NEXT_PUBLIC_DEMO=true` and seeded with `npm run demo:seed`:
```sh
cd e2e && npm ci && npx playwright install chromium
npx playwright test                       # BASE_URL and API_URL default to http://localhost:3000 and :8080
BASE_URL=https://coursenest.dev API_URL=https://api.coursenest.dev npx playwright test
```
`.github/workflows/smoke.yml` runs them against production after every deploy (a failure marks the release red) and every 30 minutes, except during the nightly backup and demo reset. The scheduled run is the uptime check: GitHub emails a failed run to whoever last changed the schedule, and it pauses scheduled workflows after 60 days without activity in the repository (re-enable it under Actions > Smoke). On failure the run keeps the HTML report and traces as the `smoke-report` artifact.

## Deploy to production
CourseNest runs at https://coursenest.dev with its API at https://api.coursenest.dev, on one 2 GB Lightsail server shared with another app. The server itself (Docker, the `deploy` user, SSH hardening and a shared reverse proxy) is set up by the portfolio-server repository, not by this one: [nginx-proxy](https://github.com/nginx-proxy/nginx-proxy) on ports 80 and 443 routes each request by host name, and [acme-companion](https://github.com/nginx-proxy/acme-companion) obtains and renews Let's Encrypt certificates. The proxy creates the Docker network `proxy`; CourseNest is one app that joins it. Nothing is built on the server: GitHub Actions builds the images and the server pulls them.

`compose.prod.yaml` runs `ghcr.io/onopchenko-mark/lms-backend` and `lms-frontend` at version `IMAGE_TAG`, plus Piston for the code runner; profile pictures live in the `profiles` volume and the database on MongoDB Atlas. Only the two app containers join the `proxy` network, and no container publishes a port. Every setting comes from `/srv/lms/.env.prod`; `.env.prod.example` explains each one. `NEXT_PUBLIC_*` values are compiled into the frontend bundle, so they are build arguments and a frontend image works only for the API host it was built with.

### How a release works
`.github/workflows/release.yml` runs on every push to `main`, which is a merged pull request (those that change only `*.md` files are skipped), when a `v*` tag is pushed, or when started from Actions > Release > Run workflow:
1. It checks the frontend build variables, then runs the whole CI workflow on the commit; nothing is published unless both pass.
2. It builds both images for `linux/amd64` and pushes them to GHCR tagged with the commit SHA and `latest`. The packages are private: they keep their own visibility, whatever the repository's.
3. Unless "deploy" was unticked, it connects to the server over SSH as `deploy` (the host key is pinned), copies `compose.prod.yaml`, `deploy/deploy.sh` and `deploy/backup.sh` from the same commit to `/srv/lms`, logs the server in to `ghcr.io` with the run's own `GITHUB_TOKEN` (sent on stdin; it expires when the job ends), runs `deploy/deploy.sh <sha>`, and logs the server out again, also when the deploy failed. No registry token stays on the server.
4. It runs the smoke tests (see [Smoke tests](#smoke-tests)) against production; a failure marks the release failed but does not roll back.

Only one release runs at a time, in the order they were started, so an older commit is never deployed over a newer one. A running release is never cancelled; when several are waiting, only the newest runs and the others are cancelled. `deploy/deploy.sh`:
- stops with a clear message if `.env.prod` or the `proxy` network is missing;
- makes sure the `deploy` user's crontab holds the nightly backup (03:30, `# lms-backup`) and demo reset (04:00, `# lms-demo-reset`), touching only those two lines (server time, UTC on Lightsail);
- pulls, writes the SHA into `IMAGE_TAG` in `.env.prod`, runs `docker compose up -d --wait`, and fails unless every service is healthy, printing the status and the last log lines;
- installs the Piston languages that are missing (`npm run runner:install` in the backend container; a no-op once they are installed, a few minutes the first time);
- removes CourseNest images no container uses (found by their `org.opencontainers.image.source` label; other apps' images are left alone).

### One-time setup
1. **Database.** In MongoDB Atlas, create a free M0 cluster in the region closest to the server. Under Database Access add a user with read and write access; under Network Access allow the server's static IP. Copy the `mongodb+srv://` connection string (Connect > Drivers) and add the database name: `...mongodb.net/lms?retryWrites=true&w=majority`. M0 has no Atlas backups, which is why `deploy/backup.sh` exists.
2. **Server and DNS.** Set up the server with the portfolio-server repository. Create A records for `coursenest.dev` and `api.coursenest.dev` pointing at the static IP, DNS only (not proxied through a CDN), so Let's Encrypt and WebSockets reach nginx-proxy directly.
3. **Deploy key.** On your machine, create the key pair GitHub Actions will log in with, and register the app (the `portfolio` SSH alias is the one from the portfolio-server README):
   ```sh
   ssh-keygen -t ed25519 -N '' -C lms-deploy -f lms-deploy
   ssh portfolio "sudo bash portfolio-server/add-app.sh lms '$(cat lms-deploy.pub)'"
   ```
   It creates `/srv/lms` and `/srv/lms/backups`, lets the key log in as `deploy` (without forwarding or a terminal), and prints the four secrets for step 5. It is safe to run again.
4. **Server settings.** From the repository on your machine, copy the template to the server with mode 600 and give it a fresh session secret, then fill in `APP_HOST=coursenest.dev`, `API_HOST=api.coursenest.dev`, `MONGO_URI_PROD` and the optional settings:
   ```sh
   ssh portfolio "sudo -u deploy sh -c 'umask 077 && cat >/srv/lms/.env.prod'" < .env.prod.example
   ssh portfolio "sudo -u deploy sed -i \"s/^SESSION_SECRET=\$/SESSION_SECRET=\$(openssl rand -hex 32)/\" /srv/lms/.env.prod"
   ssh -t portfolio sudo -u deploy nano /srv/lms/.env.prod
   ```
   Leave the values unquoted (`backup.sh` reads `MONGO_URI_PROD` literally).
5. **GitHub.** In the repository settings:
   - Under Secrets and variables > Actions > Variables, add `NEXT_PUBLIC_SERVER_URL` and `NEXT_PUBLIC_SOCKET_URL`, both `https://api.coursenest.dev` (no trailing slash), and `NEXT_PUBLIC_DEMO`, `true` to show the demo buttons on the landing and login pages (see [Demo](#demo)) or `false` to hide them. The release stops within seconds if one of the three is missing or malformed. Optionally add `NEXT_PUBLIC_SITE_URL` (`https://coursenest.dev`), the site's URL in link previews, robots.txt and the sitemap (checked the same way when set); without it the API's URL without `api.` is used.
   - Under Environments, create `production`, limited to the branch `main` and the tags `v*` (so a workflow on any other branch cannot read its secrets), with the secrets `DEPLOY_HOST` (the static IP), `DEPLOY_USER` (`deploy`), `DEPLOY_SSH_KEY` (the whole private key file `lms-deploy`) and `DEPLOY_KNOWN_HOSTS` (the line `add-app.sh` printed). Then delete the private key from your machine; a new pair can always be added with `add-app.sh`.
6. **First release.** Run Actions > Release on `main` with "deploy" ticked, or merge a pull request. Certificates are issued within a minute or two of the containers starting. Then create the demo accounts right away (see [Demo accounts](#demo-accounts)).
7. **Google sign-in (optional).** In the OAuth client, add the redirect URI `https://api.coursenest.dev/api/auth/google/callback`; on the consent screen, set the home page `https://coursenest.dev`, the privacy policy `https://coursenest.dev/privacy` and the authorized domain `coursenest.dev`. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.prod`, then deploy again.

### Deploying and rolling back
Merging into `main` deploys it; nothing else is needed. To deploy again without a new commit, run Actions > Release on `main` with "deploy" ticked, or push a tag (`git tag v1.2.0 && git push origin v1.2.0`). A failed deploy leaves the failing version in place. To go back, open an earlier Release run and re-run its `deploy` job (GitHub allows re-runs for 30 days), which deploys that commit's images with its compose file and scripts (the next push to `main` deploys the newest commit again). By hand on the server, as `deploy` (`sudo -iu deploy`): `docker login ghcr.io -u <github-user>` with a personal access token that has only `read:packages`, then `bash /srv/lms/deploy/deploy.sh <sha>` and `docker logout ghcr.io`.

`IMAGE_TAG` in `.env.prod` always names the deployed version, so `docker compose -f compose.prod.yaml --env-file .env.prod <command>` in `/srv/lms` works by hand too (for example `logs backend` or `ps`).

### Backups
Every night at 03:30, `deploy/backup.sh` dumps the Atlas database with `mongodump` from a pinned `mongo` image (nothing is installed on the server) into `/srv/lms/backups/lms-<UTC time>.archive.gz` and keeps the newest 7. `journalctl -t lms-backup` shows its output, and `bash /srv/lms/deploy/backup.sh` runs it by hand. To restore one, as `deploy` in `/srv/lms` (`--drop` replaces each collection in the backup):
```sh
docker run --rm -i --env-file <(grep '^MONGO_URI_PROD=' .env.prod) \
  mongo:8.0.38@sha256:479e85ced54ffb8a40dade1dcde2da2a9ae858515b9415e9cc54bfb8f0575d01 \
  sh -c 'exec mongorestore --uri="$MONGO_URI_PROD" --gzip --archive --drop' < backups/lms-<time>.archive.gz
```
The backups cover the database (with uploaded files, which are in GridFS) but not profile pictures, and they sit on the server's disk: copy them off now and then, or turn on Lightsail's automatic snapshots.

### Storage
Atlas M0 stops all writes at 512 MB. `STORAGE_SOFT_LIMIT_MB` (400 by default in `compose.prod.yaml`) keeps room for sessions and grading: once the database's data and index size (checked at most once a minute) reaches it, uploads, new courses, new modules, new exercises and document edits that grow a document are refused with 507 "Storage is almost full. Try again later.", while sign-in, reads, deletes and grading without files keep working. `docker compose logs backend` then shows "Database storage over STORAGE_SOFT_LIMIT_MB". Empty turns the guard off.

### Demo accounts
The demo accounts (see [Demo](#demo)) are reset every night at 04:00 by `npm run demo:reset` in the backend container (`journalctl -t lms-demo-reset` shows its output). Create them straight after the first deploy rather than waiting for that run, because sign-up does not verify email addresses and anyone who registers a demo address first makes every seed fail. To create or reset them now, as `deploy` in `/srv/lms`: `docker compose -f compose.prod.yaml --env-file .env.prod exec backend npm run demo:reset`.

### Memory
The server has 2 GB of memory (plus 2 GB swap) shared with another app, so every container is capped: backend 384 MB, frontend 256 MB and Piston 700 MB. Piston runs at most 2 jobs at once (more wait in its queue), each with 256 MB, a time limit and 64 KB of output per stream, and each user may start 10 runs a minute and 200 a day; the backend sends at most 4 runs to Piston at once (one per user, two per address), and more are refused at once with "Code runner is busy". `docker stats --no-stream` shows the actual use. To turn the code runner off, set `PISTON_URL=` (empty) in `.env.prod` and run `docker compose -f compose.prod.yaml --env-file .env.prod up -d --scale piston=0` in `/srv/lms`: "Run" then answers "Code runner is not configured" and Piston's memory is free. Later deploys keep it off until `PISTON_URL=http://lms-piston:2000` is restored.

### Security notes
Exercise runs execute code from any account that passes the rules above, so the runner is the most exposed part of the stack. Piston sandboxes each run with isolate (namespaces, cgroups, time, memory and output limits, no network), but the pinned image is unmaintained (Node 15 on Debian 10, and Piston's code has not changed since early 2025) and the container runs privileged, so the host kernel is the real boundary: a kernel exploit from inside a run would reach the host. What limits the exposure:
- only established accounts run code, with per-user limits and a few runs at a time (see [Memory](#memory)), and runs have no network (keep `PISTON_DISABLE_NETWORKING` at its default);
- Piston publishes no port and is not on the `proxy` network, so it cannot be reached from the internet, only through the backend;
- the backend sends only the program text and returns students only a verdict.

Recommended on the host: automatic kernel and OS security updates (the kernel matters most), `kernel.io_uring_disabled=2` if nothing else on the server needs io_uring, and nothing sensitive on the same machine that the app does not need. To remove the risk entirely, turn the runner off (see [Memory](#memory)); the longer-term fix is a Piston image rebuilt on a supported base with a current isolate and its seccomp filter.

## Contributing
`main` is the only long-lived branch and is protected: changes reach it only through a pull request from a short-lived branch whose CI checks (`server`, `client`, `docker`, `runner`) passed, for administrators too, and it cannot be force-pushed or deleted. Merging deploys to production (see [How a release works](#how-a-release-works)).

## License
This is a course project, code is not for commercial use.

