# Replay protocol and checks

Follow the [submission README](../README.md#2-connect-the-pi) to start and pair the Pi. Replay uses the [bundled input](../backend/model/replay-input.json) and the [reference predictions](../backend/model/replay-expected.json).

The laptop backend checks the Pi model hash before it creates a session. The Pi predicts locally and returns an EventBatch for that session. The backend stores the batch through the same ingest code as the public live API.

| Operation | Expected result |
| --- | --- |
| Start replay | Three predictions in order, benign → malicious → benign |
| Resend batch | Accepted 0, duplicates 3 and total received 3 |
| Stop replay | Existing predictions stay visible |
| POST the original batch to a stopped session | HTTP 409 with code `session_stopped` |

For an API check, open Swagger at `/docs` on the API address printed by the Windows launcher. Read the session with `GET /live/sessions/{id}/events?after_seq=0&limit=2`. Use the returned `next_after_seq` to read the final row. See the [Live API contract](live-api-contract.md) for the EventBatch format, cursor reads and error codes.

The [standalone sender](../scripts/pi_replay_sender.py) remains available for direct API integration tests. Use the model and freeze paths from the extracted ZIP and point it to the backend address used for that test.
