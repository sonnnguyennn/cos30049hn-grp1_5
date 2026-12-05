# Manual Analysis upload reference

Use the [submission README](../README.md#run-on-windows) to start IoTGuard and open Manual Analysis.

`POST /predict` accepts a UTF-8 CSV or JSON file in the multipart field `file`. Each row must contain 115 extracted traffic statistics in the exact order in the [freeze manifest](../backend/model/freeze.json), under `input_contract.feature_order`. Use the raw feature values. To classify new traffic, use an extractor that reproduces those statistics, units and order, and evaluate it with suitable labelled verification data for the target traffic.

| Format | Required content |
| --- | --- |
| CSV | Header with the ordered feature names, followed by at least one numeric data row. |
| JSON | Object with `feature_order` and a nonempty `rows` array. Each row is an array of 115 JSON numbers. |

Both formats accept optional sample names and ground-truth labels. See the [response contract](analysis-response.md#optional-upload-metadata) for metadata rules. The [backend guide](../backend/README.md#endpoints) lists default size and row limits.

## Try the API

Run either command in Windows PowerShell from the ZIP root while the backend is listening at `http://127.0.0.1:8000`.

```powershell
curl.exe -sS -F "file=@backend/examples/predict_input.csv" http://127.0.0.1:8000/predict
curl.exe -sS -F "file=@backend/examples/predict_input.json" http://127.0.0.1:8000/predict
```

In Swagger at `/docs` on the printed API address, expand `POST /predict`, choose **Try it out**, select one of the example files and execute. The same files work in the browser through Manual Analysis.

The [CSV](../backend/examples/predict_input.csv) and [JSON](../backend/examples/predict_input.json) are the two upload files. They contain the same three synthetic rows and return 3 records, 115 features, 2 benign and 1 malicious with identical probabilities. Replay uses separate approved VALIDATION sets of three and 30 records.

The other JSON files in the examples folder show API responses, error bodies and `live_*.json` requests or test fixtures. Use [the examples guide](../backend/examples/README.md) to identify their purpose.

## Response and errors

HTTP 200 returns `traffic_analysis_v2` with the model hash, batch summary, per-row predictions and feature statistics. See the [response contract](analysis-response.md) for the fields.

| Status | Cause |
| --- | --- |
| 400 | Unsupported extension or encoding, invalid feature names or order, invalid values, wrong row length or too many rows. |
| 413 | Uploaded file exceeds the byte limit. |
| 422 | Missing or invalid multipart file field. |
| 503 | Frozen model or input contract is unavailable. |

FastAPI returns the error under `detail`. On 422, the field contains a validation list.
