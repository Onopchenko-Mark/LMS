

# @UTSC-CSCC01-Software-Engineering/LMS
A learning management system like Quercus, but better.

## Motivation
- **Current systems like Quercus have usability issues to both the educators and students, such as poor grade tracking, limited engagement tools, and complicated managing of assignments. Often this leads to an improper use of functions and more frustrations.**
- **Our project aims to deliver an intuitive and comprehensive system for efficient course management, student collaboration, and seamless communication.** 
- **Core functionalities include course creation and management, assignment submissions with deadline tracking, accurate grade tracking, personal study notes for students, and tools to assist educators and teaching assistants in their administrative tasks.** 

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
Requires Node.js 20+ and a MongoDB instance (for example `docker compose up -d mongo`).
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

Put them in `server/.env`, or export them before `docker compose up` (the compose file passes them through).
A verified Google email that matches an existing account signs in to that account. Signup does not verify emails, so linking also signs that account out everywhere else; whoever registered the address may still know its password, which the owner can change in their profile. New users get a username from their email, which they can change in their profile, and can set a password there later.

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
cd server && npm test                # Mocha; needs MongoDB and MONGO_URI_TEST in server/.env
cd server && npm run test:security   # access-control and hardening regression suite
cd client && npm run lint && npm run typecheck && npm test
```
CI (`.github/workflows/ci.yml`) runs all of these, the client production build and the Docker image builds on every pull request and on `main`.

## Contribution
The project follows the Git Flow model designs.

- **<u>main</u>** branch contains the production-ready codes, containing the latest stable release. All the well-tested **<u>release</u>** branches should be merged into the **<u>main</u>** branch.
- **<u>develop</u>** branch is a staging area for the next release, containing all the feature branches that are going to be merged. All the well-tested **<u>Feature #i</u>** branches should be merged into the **<u>develop</u>** branch.
- **<u>feature #i</u>** branch is for adding individual new features. After individual testing of new features, they should be merged into **<u>develop</u>** branch for further testing. For tracking purposes, we will not delete the branches after merging.
- **<u>release</u>** branch is created after the **<u>develop</u>** branch is ready for a new release. It allows final adjustments and bug fixes before merging into the **<u>main</u>** branch.
- **<u>hotifx</u>** branch is created to address a critical bug in the **<u>main</u>** branch. It should be merged back into both **<u>main</u>** and **<u>develop</u>**.

New issues in the tab **<u>Issues</u>** on GitHub can be used to report any bugs in the releases.

Pull Requests can be created in the tab **<u>Pull requests</u>** on GitHub. All the merges must be done through pull requests.

Feel free to do pull requests and contribute to the project!

## Built with
[![TypeScript](https://img.shields.io/badge/typescript-3178c6?style=for-the-badge&logo=typescript&logoColor=ffffff)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/react-23272f?style=for-the-badge&logo=react)](https://reactjs.org/)
[![Tailwind CSS](https://shields.io/badge/tailwind%20css-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=ffffff)](https://tailwindcss.com/)
[![ESLint](https://shields.io/badge/eslint-4b32c3?style=for-the-badge&logo=eslint&logoColor=ffffff)](https://eslint.org/)

## License
This is a course project, code is not for commercial use.

[git-link]:       https://git-scm.com/downloads
[nodejs-link]:       https://nodejs.org/en/download/
