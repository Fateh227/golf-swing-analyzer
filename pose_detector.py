"""
pose_detector.py
Process a golf swing video using MediaPipe pose estimation.
Tracks both arms and selects the one with better visibility.
Returns per-frame data + swing summary.
"""

import cv2
import mediapipe as mp
import numpy as np

from angle_calculator import calculate_angle
from swing_analysis import compare_with_pro
from database import save_swing_result

mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils
mp_drawing_styles = mp.solutions.drawing_styles


def _get_arm_landmarks(landmarks, side: str) -> tuple:
    """
    Extract shoulder, elbow, wrist landmarks for the given side.
    Returns (shoulder, elbow, wrist, min_visibility).
    """
    if side == "left":
        shoulder_lm = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER]
        elbow_lm    = landmarks[mp_pose.PoseLandmark.LEFT_ELBOW]
        wrist_lm    = landmarks[mp_pose.PoseLandmark.LEFT_WRIST]
    else:
        shoulder_lm = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER]
        elbow_lm    = landmarks[mp_pose.PoseLandmark.RIGHT_ELBOW]
        wrist_lm    = landmarks[mp_pose.PoseLandmark.RIGHT_WRIST]

    min_visibility = min(
        shoulder_lm.visibility,
        elbow_lm.visibility,
        wrist_lm.visibility,
    )

    shoulder = [shoulder_lm.x, shoulder_lm.y]
    elbow    = [elbow_lm.x,    elbow_lm.y]
    wrist    = [wrist_lm.x,    wrist_lm.y]

    return shoulder, elbow, wrist, min_visibility


def process_video(video_path: str) -> dict:
    """
    Analyse a golf swing video.
    - Automatically picks the arm with better landmark visibility.
    - Filters out anatomically impossible elbow angles.
    - Saves the result to the database.
    - Returns a rich summary dict.
    """
    cap = cv2.VideoCapture(video_path)

    if not cap.isOpened():
        return {"error": f"Cannot open video: {video_path}"}

    total_frames        = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps                 = int(cap.get(cv2.CAP_PROP_FPS)) or 30
    pose_detected_frames = 0

    left_angles:  list[float] = []
    right_angles: list[float] = []
    frame_data:   list[dict]  = []

    pose = mp_pose.Pose(
        static_image_mode=False,
        model_complexity=2,          # most accurate
        smooth_landmarks=True,
        min_detection_confidence=0.6,
        min_tracking_confidence=0.6,
    )

    frame_idx = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = pose.process(rgb)

        if results.pose_landmarks:
            pose_detected_frames += 1
            lm = results.pose_landmarks.landmark

            l_shoulder, l_elbow, l_wrist, l_vis = _get_arm_landmarks(lm, "left")
            r_shoulder, r_elbow, r_wrist, r_vis = _get_arm_landmarks(lm, "right")

            l_angle = calculate_angle(l_shoulder, l_elbow, l_wrist)
            r_angle = calculate_angle(r_shoulder, r_elbow, r_wrist)

            # Filter anatomically valid range
            if 50 <= l_angle <= 185:
                left_angles.append(l_angle)
            if 50 <= r_angle <= 185:
                right_angles.append(r_angle)

            frame_data.append({
                "frame":        frame_idx,
                "left_angle":   round(l_angle, 2),
                "right_angle":  round(r_angle, 2),
                "left_vis":     round(l_vis, 3),
                "right_vis":    round(r_vis, 3),
            })

        frame_idx += 1

    cap.release()
    pose.close()

    # ------------------------------------------------------------------ #
    # Guard: no usable data
    # ------------------------------------------------------------------ #
    if not left_angles and not right_angles:
        return {
            "error": (
                "No valid pose landmarks detected. "
                "Ensure the golfer is fully visible and well-lit."
            )
        }

    # ------------------------------------------------------------------ #
    # Pick the arm with more valid frames (better camera angle)
    # ------------------------------------------------------------------ #
    if len(left_angles) >= len(right_angles):
        arm_used   = "left"
        angles     = left_angles
    else:
        arm_used   = "right"
        angles     = right_angles

    avg_angle   = float(np.mean(angles))
    max_angle   = float(np.max(angles))
    min_angle   = float(np.min(angles))
    angle_range = max_angle - min_angle

    comparison = compare_with_pro(avg_angle)

    # ------------------------------------------------------------------ #
    # Save to DB
    # ------------------------------------------------------------------ #
    save_swing_result(
        video_name           = video_path,
        average_angle        = round(avg_angle, 2),
        max_angle            = round(max_angle, 2),
        min_angle            = round(min_angle, 2),
        angle_range          = round(angle_range, 2),
        swing_score          = comparison["score"],
        score_label          = comparison["score_label"],
        severity             = comparison["severity"],
        feedback             = comparison["feedback"],
        total_frames         = total_frames,
        pose_detected_frames = pose_detected_frames,
        fps                  = fps,
        arm_used             = arm_used,
    )

    detection_rate = (
        round(pose_detected_frames / total_frames * 100, 1)
        if total_frames > 0 else 0
    )

    return {
        "total_frames":         total_frames,
        "fps":                  fps,
        "processed_frames":     frame_idx,
        "pose_detected_frames": pose_detected_frames,
        "detection_rate_pct":   detection_rate,
        "pose_detected":        pose_detected_frames > 0,
        "arm_used":             arm_used,
        "swing_summary": {
            "average_elbow_angle": round(avg_angle, 2),
            "max_elbow_angle":     round(max_angle, 2),
            "min_elbow_angle":     round(min_angle, 2),
            "angle_range":         round(angle_range, 2),
            "comparison":          comparison,
        },
        "frame_data":   frame_data,   # per-frame angles for frontend chart
        "message":      "Professional swing analysis completed.",
    }