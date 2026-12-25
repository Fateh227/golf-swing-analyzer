# Swing Matrix

Upload a golf swing video to review posture, joint angles and swing feedback. The FastAPI backend processes frames with OpenCV and MediaPipe and saves results in SQLite. The React interface shows results and score trends.

## Run locally

Use Python 3.11 and Node.js. From the project root on macOS or Linux, run

```sh
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

In a second terminal, run

```sh
cd frontend
npm ci
npm run dev
```

Open the local address printed by Vite. The backend uses port 8000. If MediaPipe reports a missing solutions module, use a version that includes the legacy Pose API.

## Video privacy

Use videos you have permission to process. Recordings, comparison outputs and the local database are excluded from this repository. Side-by-side comparison is optional and requires a local reference clip at `videos/pro_videos/tiger.mp4`.
