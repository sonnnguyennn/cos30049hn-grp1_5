import json
import logging
import os
import re
from contextlib import asynccontextmanager

import numpy as np
import xgboost as xgb

from fastapi import FastAPI, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from .analysis_store import get_report, init_db, list_analyses, save_analysis
from .analyze_csv import analyze_file, load_model
from .live import register_live
from .live_schemas import ModelInfo
from .pi import router as pi_router
from .predictor import N_FEATURES, THRESHOLD
from .responses import AnalysisResponse
from .upload_limits import MAX_UPLOAD_BYTES, UPLOAD_LIMIT_MESSAGE


@asynccontextmanager
async def lifespan(app: FastAPI):
    await run_in_threadpool(init_db)
    yield


app = FastAPI(title="IoTGuard API", lifespan=lifespan)
register_live(app)
app.include_router(pi_router)

local_web_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
configured_web_origin = os.environ.get("IOTGUARD_WEB_ORIGIN", "")
if re.fullmatch(r"http://127\.0\.0\.1:300[0-9]", configured_web_origin):
    local_web_origins.append(configured_web_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=local_web_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

CHUNK_BYTES = 64 * 1024
MODEL_UNAVAILABLE_MESSAGE = "The prediction model is unavailable; contact the operator"


class FileInfo(BaseModel):
    filename: str
    size_bytes: int
    content_type: str | None


@app.get(
    "/model/info",
    response_model=ModelInfo,
    responses={503: {"description": "Frozen model unavailable"}},
)
def get_model_info():
    """Describe the frozen model the backend serves (name, hash, 115-column input order)."""
    try:
        predictor = load_model()
        objective = json.loads(predictor.booster.save_config())["learner"]["objective"]["name"]
    except (OSError, RuntimeError, ValueError, KeyError, TypeError) as error:
        logging.getLogger(__name__).error("Model information unavailable: %s", error)
        raise HTTPException(503, MODEL_UNAVAILABLE_MESSAGE) from error
    return ModelInfo(
        model_id=predictor.model_id,
        model_sha256=predictor.model_sha256,
        algorithm="XGBoost",
        objective=objective,
        threshold=THRESHOLD,
        feature_count=N_FEATURES,
        feature_order=predictor.feature_order,
        input_view="raw",
        scaling_applied=False,
        runtime={"numpy": np.__version__, "xgboost": xgb.__version__},
    )


@app.get("/analyses")
def get_analyses(
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    return list_analyses(limit, offset)


@app.get("/analyses/{analysis_id}/report")
def download_report(analysis_id: int):
    path = get_report(analysis_id)
    if path is None:
        raise HTTPException(404, "Analysis report not found")
    return FileResponse(
        path, media_type="application/json", filename=f"analysis-{analysis_id}.json"
    )


@app.post("/files/inspect")
async def inspect_file(file: UploadFile) -> FileInfo:
    filename = file.filename or "unnamed"
    content_type = file.content_type
    size = 0

    try:
        while chunk := await file.read(CHUNK_BYTES):
            size += len(chunk)
            if size > MAX_UPLOAD_BYTES:
                raise HTTPException(
                    status_code=413,
                    detail=UPLOAD_LIMIT_MESSAGE,
                )

        if size == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty",
            )
    finally:
        await file.close()

    return FileInfo(
        filename=filename,
        size_bytes=size,
        content_type=content_type,
    )


@app.post(
    "/predict",
    response_model=AnalysisResponse,
    responses={
        400: {"description": "Invalid feature input"},
        413: {"description": "Upload exceeds limit"},
        503: {"description": "Frozen model unavailable"},
    },
)
async def predict_file(file: UploadFile):
    # Read in chunks so an oversized upload is rejected early.
    content = bytearray()
    try:
        while chunk := await file.read(CHUNK_BYTES):
            content.extend(chunk)
            if len(content) > MAX_UPLOAD_BYTES:
                raise HTTPException(413, UPLOAD_LIMIT_MESSAGE)
    finally:
        await file.close()

    try:
        result = await run_in_threadpool(analyze_file, content, file.filename or "")
    except ValueError as error:
        raise HTTPException(400, str(error))
    except (OSError, RuntimeError) as error:
        logging.getLogger(__name__).error("Prediction resource unavailable: %s", error)
        raise HTTPException(503, MODEL_UNAVAILABLE_MESSAGE) from error

    response = AnalysisResponse.model_validate(result)
    await run_in_threadpool(save_analysis, response.model_dump(mode="json"))
    return response
