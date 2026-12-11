# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Deployment configuration

For the Vercel project, add these environment variables and redeploy:

```text
VITE_API_URL=https://pulseworks-ai-dig4.onrender.com/api
VITE_SOCKET_URL=https://pulseworks-ai-dig4.onrender.com
```

Vite embeds `VITE_*` values into the frontend at build time, so configure them
in Vercel's project environment settings rather than the backend's `.env` or
the frontend container's runtime environment. The frontend defaults to
same-origin `/api` and Socket.IO URLs for local or Docker proxy setups.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
