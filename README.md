# CodeGuardian

CodeGuardian is a production-oriented, full-stack code quality and security intelligence platform with a React dashboard, Express API, MongoDB models, GitHub integration hooks, rule-based scanning, optional AI review, and containerized deployment support.

## Problem
Development teams need an understandable view of repository security, code quality, dependencies, and pull request risk without placing untrusted repository code on external services or exposing credentials to browser code.

## Architecture
```text
Browser -> React/Vite/Tailwind -> Express REST API -> MongoDB
                                      |
                                      +-> GitHub API (backend token)
                                      +-> Rule/Semgrep scanner
                                      +-> Optional LLM API
```

## Technology
- Frontend: React 19, TypeScript, Tailwind CSS, React Router, Axios, Recharts
- Backend: Node.js, Express, Mongoose, JWT, bcrypt
- Data: MongoDB
- Security: Helmet, CORS allowlist, centralized validation/error handling
- Scanning: Semgrep container and safe rule-based fallback
- Deployment: Docker Compose and GitHub Actions

## Features
Landing, authentication, dashboard, repository connection, analysis, findings, quality, dependencies, pull requests, history, settings/admin concepts, dark/light themes, notifications, charts, loading/error states, and responsive navigation.

## Repository layout
```text
CodeGuardian/
  frontend/       React application
  backend/        Express API
  scanner/        Semgrep container
  docs/           Additional documentation
  .github/workflows/
  docker-compose.yml
```

## Local setup
1. Install Node.js 22+, MongoDB (or Docker), and Git.
2. Copy `.env.example` to `backend/.env` and set values.
3. Install and run:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev

cd ../backend
npm.cmd install
npm.cmd start
```
MongoDB must be running locally or `MONGODB_URI` must point to your database.

### Environment
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: long random secret for session tokens.
- `CORS_ORIGIN`: comma-separated allowed frontend origins.
- `GITHUB_TOKEN`: backend-only GitHub personal access token or OAuth access token.
- `LLM_API_KEY`: optional provider key. The application works with its rule-based fallback without it.
- `LLM_API_URL`: optional provider endpoint.

Never add real secrets to `.env.example`, source control, or frontend code.

## GitHub setup
Create a fine-grained token with only the repositories and read permissions required. GitHub OAuth is the recommended multi-user production path; this starter uses a backend environment token. Review and authorize repositories before any analysis.

## Docker
Docker/Compose must be installed and running:
```powershell
docker compose up --build
```
Open `http://localhost:5173` and `http://localhost:4000/api/health`.

## API
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/dashboard`
- `GET /api/github/repos`
- `POST /api/repositories`
- `GET /api/repositories`
- `POST /api/scans`
- `GET /api/scans`
- `POST /api/scans/:id/findings`
- `GET /api/findings`
- `POST /api/ai/review`
- `GET /api/docs`

Interactive API documentation is available at `/api/docs` and health at `/api/health`.

## Testing
```powershell
cd frontend
npm.cmd test -- --run
npm.cmd run build

cd ../backend
npm.cmd test
```

## Security and scanner behavior
Repository code must only be scanned when authorized. CodeGuardian does not execute scanned repository code, automatically modify source, or push changes. The built-in fallback is heuristic and should be treated as unverified. Semgrep/container execution is for production hardening and should run on isolated, read-only input. Scanner findings and AI suggestions are explicitly distinguished in the API/UI model.

## Screenshots
Add application screenshots here.

## Future enhancements
- GitHub OAuth and encrypted token vault
- Isolated worker queue and Semgrep/OSV result normalization
- Full provider-adapter LLM integration
- Real-time scan progress
- PR comments and checks
- Organization policy and audit logs
