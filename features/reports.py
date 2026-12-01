from flask import Blueprint, jsonify, request
from db import get_db_connection
from helper import validate_year, validate_month

reports_bp = Blueprint("reports", __name__)

@reports_bp.route("/course-completion", methods=["GET"])
def course_completion_report():
    year, err = validate_year(request.args.get("year"))
    if err: return jsonify({"error": err}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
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
        return jsonify(cursor.fetchall()), 200
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
    finally:
        cursor.close()
        connection.close()

@reports_bp.route("/provider-demographics", methods=["GET"])
def provider_demographics_report():
    year, err = validate_year(request.args.get("year"))
    if err: return jsonify({"error": err}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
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
        return jsonify(cursor.fetchall()), 200
    
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500
    
    finally:
        cursor.close()
        connection.close()

@reports_bp.route("/benchmarking", methods=["GET"])
def university_benchmarking_report():
    year, err = validate_year(request.args.get("year"))
    if err: return jsonify({"error": err}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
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
        return jsonify(cursor.fetchall()), 200
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
    finally:
        cursor.close()
        connection.close()

@reports_bp.route("/topic-trend", methods=["GET"])
def topic_trend_report():
    month, err = validate_month(request.args.get("month"))
    if err:
        return jsonify({"error": err}), 400

    year, err = validate_year(request.args.get("year"))
    if err: return jsonify({"error": err}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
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
        return jsonify(cursor.fetchall()), 200
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
    finally:
        cursor.close()
        connection.close()