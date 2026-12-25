"""
swing_analysis.py
Compare a user's swing metrics against pro reference values.
"""

# Pro reference angles per swing phase (degrees)
PRO_PHASE_ANGLES = {
    "address":       {"left": 160, "right": 160},
    "backswing":     {"left": 90,  "right": 95},
    "top":           {"left": 75,  "right": 80},
    "downswing":     {"left": 110, "right": 115},
    "impact":        {"left": 178, "right": 178},
    "follow_through":{"left": 130, "right": 125},
}

# Overall pro benchmark (impact is the critical frame)
PRO_IMPACT_ANGLE = 178


def calculate_swing_score(average_angle: float, pro_angle: float = PRO_IMPACT_ANGLE) -> int:
    """
    Score 0-100 based on how close average angle is to pro benchmark.
    Each degree of difference deducts 2 points.
    """
    difference = abs(pro_angle - average_angle)
    score = max(0, 100 - int(difference * 2))
    return score


def get_score_label(score: int) -> str:
    if score >= 90:
        return "Pro Level"
    elif score >= 75:
        return "Advanced Amateur"
    elif score >= 60:
        return "Good Amateur"
    elif score >= 45:
        return "Intermediate"
    else:
        return "Beginner"


def compare_with_pro(user_angle: float, pro_angle: float = PRO_IMPACT_ANGLE) -> dict:
    """
    Return a detailed comparison dict for a single angle vs pro reference.
    """
    difference = pro_angle - user_angle
    abs_diff = abs(difference)

    if abs_diff < 5:
        feedback = (
            "Excellent! Your elbow angle is virtually identical to a professional swing. "
            "Focus on consistency and maintaining this position under pressure."
        )
        severity = "excellent"

    elif abs_diff < 15:
        if difference > 0:
            feedback = (
                f"Good swing! Extend your lead arm slightly — aim to open the elbow angle "
                f"by about {round(abs_diff, 1)}°. This will help maximise club-head speed at impact."
            )
        else:
            feedback = (
                f"Close! Reduce your elbow angle by around {round(abs_diff, 1)}°. "
                f"A slightly more bent lead arm through impact will improve your ball striking."
            )
        severity = "good"

    elif abs_diff < 30:
        if difference > 0:
            feedback = (
                f"Your lead arm is too bent at impact — increase the elbow angle by "
                f"{round(abs_diff, 1)}°. Practice impact bag drills to groove a straighter arm position."
            )
        else:
            feedback = (
                f"Your lead arm is hyper-extended — reduce the elbow angle by "
                f"{round(abs_diff, 1)}°. Focus on a relaxed grip and smooth transition from the top."
            )
        severity = "needs_work"

    else:
        feedback = (
            f"Significant deviation of {round(abs_diff, 1)}° from the pro benchmark. "
            f"Consider working with a coach on your impact position and arm structure through the hitting zone."
        )
        severity = "significant"

    score = calculate_swing_score(user_angle, pro_angle)

    return {
        "user_angle":   round(user_angle, 2),
        "pro_angle":    round(pro_angle, 2),
        "difference":   round(difference, 2),
        "abs_difference": round(abs_diff, 2),
        "feedback":     feedback,
        "severity":     severity,
        "score":        score,
        "score_label":  get_score_label(score),
    }