from flask import Blueprint, jsonify, request
from db import get_db_connection

reports_bp = Blueprint("reports", __name__)


def _parse_year(raw_year):
    if not raw_year:
        return None, "Query parameter 'year' is required."
    try:
        year = int(raw_year)
        if year < 1900 or year > 2100:
            return None, "Invalid 'year' value."
        return year, None
    except ValueError:
        return None, "Parameter 'year' must be an integer."


def _parse_month(raw_month):
    if not raw_month:
        return None, "Query parameter 'month' is required."
    try:
        month = int(raw_month)
        if month < 1 or month > 12:
            return None, "Parameter 'month' must be between 1 and 12."
        return month, None
    except ValueError:
        return None, "Parameter 'month' must be an integer."


# 1. Course Completion Report
# Total number of course enrollments whose completion status is 'Completed' for a given Year,
# aggregated by course (filtered using date_complete).
@reports_bp.route("/course-completion", methods=["GET"])
def course_completion_report():
    year, err = _parse_year(request.args.get("year"))
    if err:
        return jsonify({"error": err}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT
                c.course_id,
                c.course_title,
                COUNT(e.enrollment_id) AS total_completed
            FROM course c
            INNER JOIN enrollment e ON c.course_id = e.course_id
            INNER JOIN user u ON e.user_id = u.user_id
            WHERE e.completion_status = 'Completed'
              AND YEAR(e.date_complete) = %s
            GROUP BY c.course_id, c.course_title
            ORDER BY total_completed DESC, c.course_title ASC
        """
        cursor.execute(query, (year,))
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# 2. Course Provider Demographic Report
# Total number of host universities with at least one course offering published in a given Year,
# aggregated by region (year based on date_published).
@reports_bp.route("/provider-demographics", methods=["GET"])
def provider_demographics_report():
    year, err = _parse_year(request.args.get("year"))
    if err:
        return jsonify({"error": err}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT
                u.region,
                COUNT(DISTINCT u.university_id) AS university_count,
                GROUP_CONCAT(DISTINCT u.university_name ORDER BY u.university_name SEPARATOR ', ') AS universities
            FROM university u
            INNER JOIN course c ON u.university_id = c.university_id
            WHERE YEAR(c.date_published) = %s
            GROUP BY u.region
            ORDER BY university_count DESC, u.region ASC
        """
        cursor.execute(query, (year,))
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# 3. University Benchmarking Report
# Total number of course offerings and enrollees per university for a given Year.
@reports_bp.route("/benchmarking", methods=["GET"])
def university_benchmarking_report():
    year, err = _parse_year(request.args.get("year"))
    if err:
        return jsonify({"error": err}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT
                u.university_id,
                u.university_name,
                COALESCE(off.offerings, 0) AS offerings,
                COALESCE(enr.enrollees, 0) AS enrollees
            FROM university u
            LEFT JOIN (
                SELECT
                    university_id,
                    COUNT(course_id) AS offerings
                FROM course
                WHERE YEAR(date_published) = %s
                GROUP BY university_id
            ) off ON u.university_id = off.university_id
            LEFT JOIN (
                SELECT
                    c.university_id,
                    COUNT(e.enrollment_id) AS enrollees
                FROM course c
                INNER JOIN enrollment e ON c.course_id = e.course_id
                WHERE YEAR(e.date_enrolled) = %s
                GROUP BY c.university_id
            ) enr ON u.university_id = enr.university_id
            WHERE COALESCE(off.offerings, 0) > 0 OR COALESCE(enr.enrollees, 0) > 0
            ORDER BY enrollees DESC, offerings DESC, u.university_name ASC
        """
        cursor.execute(query, (year, year))
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


# 4. Topic Trend Report
# Total number of enrollments filtered by date_enrolled for a given Month and Year,
# aggregated by course.
@reports_bp.route("/topic-trend", methods=["GET"])
def topic_trend_report():
    month, month_err = _parse_month(request.args.get("month"))
    if month_err:
        return jsonify({"error": month_err}), 400

    year, year_err = _parse_year(request.args.get("year"))
    if year_err:
        return jsonify({"error": year_err}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT
                c.course_id,
                c.course_title,
                COUNT(e.enrollment_id) AS enrollment_count
            FROM course c
            INNER JOIN enrollment e ON c.course_id = e.course_id
            WHERE MONTH(e.date_enrolled) = %s
              AND YEAR(e.date_enrolled) = %s
            GROUP BY c.course_id, c.course_title
            ORDER BY enrollment_count DESC, c.course_title ASC
        """
        cursor.execute(query, (month, year))
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()