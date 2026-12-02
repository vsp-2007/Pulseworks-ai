# PulseWorks AI

PulseWorks AI uses a React/Vite frontend and an Express/Mongoose backend. The backend provides account registration and login, authenticated task CRUD, task statistics, and the sample users API.

## Run locally

1. Start MongoDB locally, or provide a `MONGO_URI` connection string.
2. Set `JWT_SECRET` before running the backend outside local development.
3. In `backend`, run `npm install` and `npm run dev`.
4. In `frontend/frontend`, run `npm install` and `npm run dev`.
5. Open the Vite URL shown in the terminal. The API is at `http://localhost:3000/api`.

The frontend keeps its current design and calls the reference-style API. Tasks are stored per authenticated user.
