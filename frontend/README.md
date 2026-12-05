# IoTGuard frontend

The Next.js dashboard uses the [FastAPI backend](../backend/README.md) for Manual Analysis, Replay and Edge Benchmark.

Use the [submission README](../README.md#1-start-on-windows) to install and start the app. The Windows launcher configures the local API address and opens the dashboard. The [upload guide](../docs/csv-upload-api-guide.md) describes accepted inputs.

## Checks

From `frontend/`, run `pnpm lint` or `pnpm build` after installing dependencies. The frontend reads `NEXT_PUBLIC_API_URL` at startup.
