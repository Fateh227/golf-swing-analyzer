import os
import uuid
import shutil

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse

from database import (
    create_database,
    get_all_swing_results,
    get_swing_result_by_id,
    get_score_trend,
)
from pose_detector import process_video
from comparison_video import create_comparison_video

# ------------------------------------------------------------------ #
# Folders
# ------------------------------------------------------------------ #
VIDEOS_DIR      = "videos"
PRO_VIDEOS_DIR  = os.path.join(VIDEOS_DIR, "pro_videos")
OUTPUTS_DIR     = "comparison_outputs"
ALLOWED_EXTS    = {".mp4", ".mov", ".avi", ".mkv", ".webm"}

for folder in [VIDEOS_DIR, PRO_VIDEOS_DIR, OUTPUTS_DIR]:
    os.makedirs(folder, exist_ok=True)

# ------------------------------------------------------------------ #
# App
# ------------------------------------------------------------------ #
app = FastAPI(
    title="Swing Matrix",
    description="AI-powered golf swing analysis backend",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

create_database()


# ------------------------------------------------------------------ #
# Health
# ------------------------------------------------------------------ #
@app.get("/")
def home():
    return {
        "status": "ok",
        "message": "Swing Matrix API v2 running",
    }


# ------------------------------------------------------------------ #
# Upload & analyse
# ------------------------------------------------------------------ #
@app.post("/upload-video/")
async def upload_video(file: UploadFile = File(...)):
    # Validate extension
    ext = os.path.splitext(file.filename)[-1].lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {ALLOWED_EXTS}",
        )

    # Save with unique name to avoid collisions
    unique_stem = f"{uuid.uuid4().hex}_{file.filename}"
    file_path   = os.path.join(VIDEOS_DIR, unique_stem)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Analyse pose
    video_data = process_video(file_path)

    if "error" in video_data:
        os.remove(file_path)
        raise HTTPException(status_code=422, detail=video_data["error"])

    # Build comparison video
    comparison_filename = f"{uuid.uuid4().hex}_comparison.mp4"
    comparison_path     = os.path.join(OUTPUTS_DIR, comparison_filename)
    pro_video_path      = os.path.join(PRO_VIDEOS_DIR, "tiger.mp4")

    comparison_url = None
    if os.path.exists(pro_video_path):
        result = create_comparison_video(
            file_path,
            pro_video_path,
            comparison_path,
        )
        if result:
            comparison_url = (
                f"http://127.0.0.1:8000/comparison-video/{comparison_filename}"
            )
    else:
        print(f"[main] Pro video not found at {pro_video_path} — skipping comparison.")

    return {
        "filename":         file.filename,
        "video_info":       video_data,
        "comparison_video": comparison_url,
        "message":          "Video processed successfully",
    }


# ------------------------------------------------------------------ #
# Serve comparison video by filename
# ------------------------------------------------------------------ #
@app.get("/comparison-video/{filename}")
def get_comparison_video(filename: str):
    path = os.path.join(OUTPUTS_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Comparison video not found.")
    return FileResponse(path, media_type="video/mp4")


# ------------------------------------------------------------------ #
# History
# ------------------------------------------------------------------ #
@app.get("/history")
def get_history():
    history = get_all_swing_results()
    return {
        "total_swings": len(history),
        "history":      history,
    }


@app.get("/history/{result_id}")
def get_single_result(result_id: int):
    result = get_swing_result_by_id(result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Result not found.")
    return result


# ------------------------------------------------------------------ #
# Score trend (for progress chart)
# ------------------------------------------------------------------ #
@app.get("/trend")
def score_trend():
    return {"trend": get_score_trend()}