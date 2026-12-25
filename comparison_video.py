"""
comparison_video.py
Side-by-side comparison video: user swing (left) vs pro swing (right).
Overlays MediaPipe skeleton, angle readout, and labels on each panel.
"""

import cv2
import mediapipe as mp
import numpy as np
import os

from angle_calculator import calculate_angle

mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils

# Custom landmark drawing spec
LANDMARK_SPEC = mp_drawing.DrawingSpec(
    color=(0, 255, 180), thickness=2, circle_radius=3
)
CONNECTION_SPEC = mp_drawing.DrawingSpec(
    color=(255, 255, 255), thickness=2
)

PANEL_W = 640
PANEL_H = 720
OUTPUT_W = PANEL_W * 2   # 1280
OUTPUT_H = PANEL_H        # 720


def _draw_angle_overlay(
    frame: np.ndarray,
    angle: float,
    label: str,
    color: tuple,
) -> np.ndarray:
    """
    Draw a semi-transparent pill with the elbow angle onto the frame.
    """
    text = f"Elbow: {angle:.1f} deg"

    # Pill background
    overlay = frame.copy()
    cv2.rectangle(overlay, (10, 10), (280, 60), (0, 0, 0), -1)
    cv2.addWeighted(overlay, 0.55, frame, 0.45, 0, frame)

    cv2.putText(
        frame, label,
        (20, 35),
        cv2.FONT_HERSHEY_DUPLEX, 0.7, color, 1, cv2.LINE_AA,
    )
    cv2.putText(
        frame, text,
        (20, 55),
        cv2.FONT_HERSHEY_DUPLEX, 0.65, (220, 220, 220), 1, cv2.LINE_AA,
    )
    return frame


def _get_elbow_angle(landmarks) -> float | None:
    """Extract the better-visible elbow angle from pose landmarks."""
    lm = landmarks.landmark

    def arm_angle(side):
        if side == "left":
            s = lm[mp_pose.PoseLandmark.LEFT_SHOULDER]
            e = lm[mp_pose.PoseLandmark.LEFT_ELBOW]
            w = lm[mp_pose.PoseLandmark.LEFT_WRIST]
        else:
            s = lm[mp_pose.PoseLandmark.RIGHT_SHOULDER]
            e = lm[mp_pose.PoseLandmark.RIGHT_ELBOW]
            w = lm[mp_pose.PoseLandmark.RIGHT_WRIST]
        vis = min(s.visibility, e.visibility, w.visibility)
        angle = calculate_angle(
            [s.x, s.y], [e.x, e.y], [w.x, w.y]
        )
        return angle, vis

    l_angle, l_vis = arm_angle("left")
    r_angle, r_vis = arm_angle("right")

    return l_angle if l_vis >= r_vis else r_angle


def create_comparison_video(
    user_video_path: str,
    pro_video_path: str,
    output_path: str,
) -> str | None:
    """
    Generate a side-by-side comparison video.
    Returns output_path on success, None on failure.
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    user_cap = cv2.VideoCapture(user_video_path)
    pro_cap  = cv2.VideoCapture(pro_video_path)

    if not user_cap.isOpened():
        print(f"[comparison_video] Cannot open user video: {user_video_path}")
        return None
    if not pro_cap.isOpened():
        print(f"[comparison_video] Cannot open pro video: {pro_video_path}")
        return None

    # Try h264 first, fall back to mp4v
    fourcc = cv2.VideoWriter_fourcc(*"avc1")
    out = cv2.VideoWriter(output_path, fourcc, 30, (OUTPUT_W, OUTPUT_H))

    if not out.isOpened():
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        out = cv2.VideoWriter(output_path, fourcc, 30, (OUTPUT_W, OUTPUT_H))

    if not out.isOpened():
        print("[comparison_video] VideoWriter failed to open.")
        return None

    pose_user = mp_pose.Pose(
        static_image_mode=False,
        model_complexity=1,
        smooth_landmarks=True,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    pose_pro = mp_pose.Pose(
        static_image_mode=False,
        model_complexity=1,
        smooth_landmarks=True,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )

    frame_num = 0

    while True:
        ret1, user_frame = user_cap.read()
        ret2, pro_frame  = pro_cap.read()

        # Loop pro video if it ends before user video
        if not ret2:
            pro_cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            ret2, pro_frame = pro_cap.read()

        if not ret1 or not ret2:
            break

        user_frame = cv2.resize(user_frame, (PANEL_W, PANEL_H))
        pro_frame  = cv2.resize(pro_frame,  (PANEL_W, PANEL_H))

        user_rgb = cv2.cvtColor(user_frame, cv2.COLOR_BGR2RGB)
        pro_rgb  = cv2.cvtColor(pro_frame,  cv2.COLOR_BGR2RGB)

        user_results = pose_user.process(user_rgb)
        pro_results  = pose_pro.process(pro_rgb)

        user_angle = None
        pro_angle  = None

        if user_results.pose_landmarks:
            mp_drawing.draw_landmarks(
                user_frame,
                user_results.pose_landmarks,
                mp_pose.POSE_CONNECTIONS,
                LANDMARK_SPEC,
                CONNECTION_SPEC,
            )
            user_angle = _get_elbow_angle(user_results.pose_landmarks)

        if pro_results.pose_landmarks:
            mp_drawing.draw_landmarks(
                pro_frame,
                pro_results.pose_landmarks,
                mp_pose.POSE_CONNECTIONS,
                LANDMARK_SPEC,
                CONNECTION_SPEC,
            )
            pro_angle = _get_elbow_angle(pro_results.pose_landmarks)

        # Draw angle overlays
        u_a = user_angle if user_angle is not None else 0.0
        p_a = pro_angle  if pro_angle  is not None else 0.0

        user_frame = _draw_angle_overlay(
            user_frame, u_a, "YOUR SWING", (0, 220, 120)
        )
        pro_frame = _draw_angle_overlay(
            pro_frame, p_a, "PRO SWING", (255, 180, 0)
        )

        # Difference banner at the bottom of user panel
        if user_angle is not None and pro_angle is not None:
            diff = pro_angle - user_angle
            diff_text = (
                f"Diff: {abs(diff):.1f} deg  "
                + ("increase" if diff > 0 else "reduce" if diff < 0 else "perfect")
            )
            diff_color = (
                (0, 200, 255) if abs(diff) < 5
                else (0, 165, 255) if abs(diff) < 20
                else (0, 80, 255)
            )
            cv2.putText(
                user_frame, diff_text,
                (20, PANEL_H - 20),
                cv2.FONT_HERSHEY_DUPLEX, 0.65, diff_color, 1, cv2.LINE_AA,
            )

        # Frame counter (top-right of combined frame)
        combined = cv2.hconcat([user_frame, pro_frame])

        cv2.putText(
            combined,
            f"Frame {frame_num:04d}",
            (OUTPUT_W - 160, 35),
            cv2.FONT_HERSHEY_DUPLEX, 0.6, (160, 160, 160), 1, cv2.LINE_AA,
        )

        out.write(combined)
        frame_num += 1

    user_cap.release()
    pro_cap.release()
    out.release()
    pose_user.close()
    pose_pro.close()

    print(f"[comparison_video] Saved → {output_path}  ({frame_num} frames)")
    return output_path