# PulseWorks AI

PulseWorks AI uses a React/Vite frontend and an Express/Mongoose backend. The backend provides account registration and login, authenticated task CRUD, task statistics, and the sample users API.

## Run locally

1. Start MongoDB locally, or provide a `MONGO_URI` connection string.
2. Create `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and the Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`). Keep `.env` private; only the backend uses these values.
3. In `backend`, run `npm install` and `npm run dev`.
4. In `frontend`, run `npm install` and `npm run dev`.
5. Open the Vite URL shown in the terminal. Vite proxies `/api` and `/socket.io` to the backend. Set `VITE_BACKEND_URL` if the backend is not at the default local development address.

## Run with Docker Compose

From the repository root, run `docker compose up --build`. The backend image includes `backend/.env`, which `npm run dev` loads at startup; Compose also passes those values to the container. Create the file before starting, and keep the image private because it contains your configuration.

For deployments where the frontend and backend use different origins, set `VITE_API_URL` to the API base URL (including `/api`) and `VITE_SOCKET_URL` to the Socket.IO server origin. These frontend variables configure endpoints only; never put `JWT_SECRET`, database credentials, or other server secrets in a `VITE_` variable.

The backend also serves Socket.IO on the same port, at the `/socket.io` path. Use a Socket.IO client to connect; a generic WebSocket request to `http://localhost:3000/` is not a valid Socket.IO connection.

Workspace cards include live chat for authenticated workspace members. Messages stream to connected members in that workspace and are not persisted, so they disappear when users leave or reload.

The workspace creator is its workspace admin. Admins can rename or delete a workspace, add existing accounts by email, and remove members; members can leave. Adding a member does not send an email invitation.

The frontend keeps its current design and calls the reference-style API. Tasks and their image attachments are stored per authenticated user. Attachments are uploaded to Cloudinary through the authenticated backend API; each task supports up to 20 images.
