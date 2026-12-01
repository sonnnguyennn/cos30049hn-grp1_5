from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from .analysis_store import get_report, init_db, list_analyses, save_analysis
from .analyze_csv import analyze_file
from .upload_limits import MAX_UPLOAD_BYTES, UPLOAD_LIMIT_MESSAGE


@asynccontextmanager
async def lifespan(app: FastAPI):
    await run_in_threadpool(init_db)
    yield

app = FastAPI(title="Goon Cave", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

CHUNK_BYTES = 64 * 1024

class GoonRequest(BaseModel):
    name: str = Field(min_length=1, max_length=67)

class GoonResponse(BaseModel):
    message: str

class FileInfo(BaseModel):
    filename: str
    size_bytes: int
    content_type: str | None

@app.post("/goon")
def goon(body: GoonRequest) -> GoonResponse:
    return GoonResponse(message=f"Message from server: Currently gooning {body.name} at the moment :3")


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
    return FileResponse(path, media_type="application/json", filename=f"analysis-{analysis_id}.json")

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


@app.post("/predict")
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
    await run_in_threadpool(save_analysis, result)
    return result
