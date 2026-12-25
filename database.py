"""
database.py
SQLite persistence for swing analysis results.
"""

import sqlite3

DATABASE_NAME = "swing_analysis.db"


def create_database():
    """Create tables if they don't already exist."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS swing_results (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            video_name          TEXT,
            average_elbow_angle REAL,
            max_elbow_angle     REAL,
            min_elbow_angle     REAL,
            angle_range         REAL,
            swing_score         INTEGER,
            score_label         TEXT,
            severity            TEXT,
            feedback            TEXT,
            total_frames        INTEGER,
            pose_detected_frames INTEGER,
            fps                 INTEGER,
            arm_used            TEXT,
            created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


def save_swing_result(
    video_name: str,
    average_angle: float,
    max_angle: float,
    min_angle: float,
    angle_range: float,
    swing_score: int,
    score_label: str,
    severity: str,
    feedback: str,
    total_frames: int,
    pose_detected_frames: int,
    fps: int,
    arm_used: str,
) -> int:
    """Insert a swing result and return the new row id."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO swing_results (
            video_name,
            average_elbow_angle,
            max_elbow_angle,
            min_elbow_angle,
            angle_range,
            swing_score,
            score_label,
            severity,
            feedback,
            total_frames,
            pose_detected_frames,
            fps,
            arm_used
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        video_name,
        average_angle,
        max_angle,
        min_angle,
        angle_range,
        swing_score,
        score_label,
        severity,
        feedback,
        total_frames,
        pose_detected_frames,
        fps,
        arm_used,
    ))

    new_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return new_id


def get_all_swing_results() -> list[dict]:
    """Return all swing results ordered newest first."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT
            id,
            video_name,
            average_elbow_angle,
            max_elbow_angle,
            min_elbow_angle,
            angle_range,
            swing_score,
            score_label,
            severity,
            feedback,
            total_frames,
            pose_detected_frames,
            fps,
            arm_used,
            created_at
        FROM swing_results
        ORDER BY created_at DESC
    """)

    rows = cursor.fetchall()
    conn.close()

    return [
        {
            "id":                   row[0],
            "video_name":           row[1],
            "average_elbow_angle":  row[2],
            "max_elbow_angle":      row[3],
            "min_elbow_angle":      row[4],
            "angle_range":          row[5],
            "swing_score":          row[6],
            "score_label":          row[7],
            "severity":             row[8],
            "feedback":             row[9],
            "total_frames":         row[10],
            "pose_detected_frames": row[11],
            "fps":                  row[12],
            "arm_used":             row[13],
            "created_at":           row[14],
        }
        for row in rows
    ]


def get_swing_result_by_id(result_id: int) -> dict | None:
    """Return a single swing result by id, or None."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()

    cursor.execute(
        "SELECT * FROM swing_results WHERE id = ?",
        (result_id,)
    )
    row = cursor.fetchone()
    conn.close()

    if not row:
        return None

    columns = [
        "id", "video_name", "average_elbow_angle",
        "max_elbow_angle", "min_elbow_angle", "angle_range",
        "swing_score", "score_label", "severity", "feedback",
        "total_frames", "pose_detected_frames", "fps",
        "arm_used", "created_at",
    ]
    return dict(zip(columns, row))


def get_score_trend() -> list[dict]:
    """Return id, created_at and swing_score for charting progress over time."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT id, created_at, swing_score, average_elbow_angle
        FROM swing_results
        ORDER BY created_at ASC
    """)

    rows = cursor.fetchall()
    conn.close()

    return [
        {
            "id":                   row[0],
            "created_at":           row[1],
            "swing_score":          row[2],
            "average_elbow_angle":  row[3],
        }
        for row in rows
    ]