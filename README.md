# PulseWorks AI

PulseWorks AI is a React and Express workspace for managing tasks. It follows the project blueprint's task, authentication, validation, and tenant-isolation foundations while using the straightforward React, Axios, Express, and Mongoose patterns in the reference projects.

## Run locally

1. Start MongoDB locally, or use an Atlas connection string.
2. Copy `backend/.env.example` to `backend/.env` and set a random `JWT_SECRET` of at least 32 characters. Keep `.env` files out of Git.
3. In `backend`, run `npm install` once and then `npm run dev`.
4. In `frontend/frontend`, run `npm install` once and then `npm run dev`.
5. Open the Vite URL shown in the terminal. The API uses `http://localhost:3000/api`.

The first account created through Register becomes the workspace admin. Task data is private to that account's workspace. The API rejects malformed task input, limits pages to 50 tasks, and returns safe JSON errors.

## Checks

- Frontend production build: `npm run build` in `frontend/frontend`
- Backend validation tests: `npm test` in `backend`

Cloud uploads, AI/RAG, sockets, CI, and cloud deployment require additional provider configuration and are not enabled in this local starter.
