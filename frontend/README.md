# IoTGuard frontend

The Next.js dashboard uses the [local backend](../backend/README.md) on port 8000.

## First-time setup on Windows

1. In the **frontend PowerShell window** at the ZIP root, enter the frontend directory.

   ```powershell
   Set-Location frontend
   ```

2. In the same window in `frontend/`, install the dependencies using the lockfile. Wait for pnpm to finish before starting the dashboard.

   ```powershell
   pnpm install --frozen-lockfile
   ```

## Start or restart the frontend

1. In the **frontend PowerShell window**, work from `frontend/`. If you opened a fresh window, go to the ZIP root and repeat the directory step above.
2. In `frontend/`, start the dashboard. Once Next.js reports that it is ready, open [the dashboard](http://127.0.0.1:3000/dashboard). If the port is busy, stop the app using it and retry.

   ```powershell
   pnpm dev --hostname 127.0.0.1 --port 3000
   ```

Keep this window open while using the dashboard. Press **Ctrl+C** here to stop it. If upload or Pi operations cannot connect, check that the backend is still listening on `127.0.0.1:8000`.

## Production build

In a Windows PowerShell window in `frontend/` with dependencies installed, run the build. Next.js should finish compilation and print the route list.

```powershell
pnpm build
```
