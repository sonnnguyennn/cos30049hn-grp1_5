# IoTGuard frontend

The Next.js dashboard uses the [local backend](../backend/README.md) on port 8000.

## First-time setup on Windows

Use the **frontend PowerShell window** at the ZIP root.

1. Enter the frontend directory.

   ```powershell
   Set-Location frontend
   ```

2. Install dependencies from the lockfile. Wait for pnpm to finish.

   ```powershell
   pnpm install --frozen-lockfile
   ```

## Start or restart the frontend

Use the **frontend PowerShell window** in `frontend/`. From a new window, return to the ZIP root and repeat step 1 above.

```powershell
pnpm dev --hostname 127.0.0.1 --port 3000
```

When Next.js reports that it is ready, open [the dashboard](http://127.0.0.1:3000/dashboard). If port 3000 is busy, close the application using it before retrying.

Keep this window open while using the dashboard. Press **Ctrl+C** here to stop it. If upload or Pi operations cannot connect, check that the backend is still listening on `127.0.0.1:8000`.

## Production build

In a Windows PowerShell window in `frontend/` with dependencies installed, run the build. Next.js should finish compilation and print the route list.

```powershell
pnpm build
```
