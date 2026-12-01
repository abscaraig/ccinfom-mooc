from flask import Blueprint, jsonify, request
from db import get_db_connection
from helper import stringify_dates

enroll_bp = Blueprint('enrollments', __name__)

VALID_STATUSES = ('Completed', 'In Progress', 'Dropped')
DATE_FIELDS = ('date_enrolled', 'date_last_active', 'date_complete')

@enroll_bp.route('/', methods=['GET'])
def get_all_enrollments():
    status_filter = request.args.get('status')

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        if status_filter:
            query = "SELECT * FROM enrollment WHERE completion_status = %s"
            cursor.execute(query, (status_filter,))
        else:
            query = "SELECT * FROM enrollment"
            cursor.execute(query)

        records = cursor.fetchall()
        stringify_dates(records, DATE_FIELDS)
        return jsonify(records), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()

@enroll_bp.route('/user/<int:user_id>', methods=['GET'])
def get_user_enrollments(user_id):
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        query = "SELECT * FROM enrollment WHERE user_id = %s"
        cursor.execute(query, (user_id,))
        records = cursor.fetchall()
        stringify_dates(records, DATE_FIELDS) 
        return jsonify(records), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()

@enroll_bp.route('/', methods=['POST'])
def add_enrollment():
    data = request.get_json(silent=True)
    if not data: return jsonify({"error": "Request must be JSON"}), 400

    user_id = data.get('user_id')
    course_id = data.get('course_id')
    status = data.get('completion_status', 'In Progress')

    if not user_id or not course_id:
        return jsonify({"error": "Missing required fields"}), 400

    if status not in VALID_STATUSES:
        return jsonify({"error": f"completion_status must be one of: {', '.join(VALID_STATUSES)}"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        cursor.execute(
            "SELECT 1 FROM enrollment WHERE user_id = %s AND course_id = %s",
            (user_id, course_id)
        )
        if cursor.fetchone(): return jsonify({"error": "User is already enrolled in this course"}), 409

        query = """
            INSERT INTO enrollment
                (user_id, course_id, completion_status, date_enrolled, date_last_active, date_complete)
            VALUES (%s, %s, %s, CURDATE(), CURDATE(),
                    CASE WHEN %s = 'Completed' THEN CURDATE() ELSE NULL END)
        """
        cursor.execute(query, (user_id, course_id, status, status))
        connection.commit()

        return jsonify({
            "message": "Enrollment created successfully",
            "enrollment_id": cursor.lastrowid,
            "user_id": user_id,
            "course_id": course_id
        }), 201

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()

@enroll_bp.route('/<int:user_id>/<int:course_id>', methods=['PUT'])
def update_enrollment_status(user_id, course_id):
    data = request.get_json(silent=True)
    if not data: return jsonify({"error": "Request must be JSON"}), 400

    new_status = data.get('completion_status')

    if not new_status:
        return jsonify({"error": "Missing required field: completion_status"}), 400

    if new_status not in VALID_STATUSES:
        return jsonify({"error": f"completion_status must be one of: {', '.join(VALID_STATUSES)}"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        query = """
            UPDATE enrollment
            SET completion_status = %s,
                date_last_active = CURDATE(),
                date_complete = CASE
                    WHEN %s = 'Completed' THEN COALESCE(date_complete, CURDATE())
                    ELSE NULL
                END
            WHERE user_id = %s AND course_id = %s
        """
        cursor.execute(query, (new_status, new_status, user_id, course_id))
        connection.commit()

        if cursor.rowcount == 0:
            cursor.execute(
                "SELECT 1 FROM enrollment WHERE user_id = %s AND course_id = %s",
                (user_id, course_id)
            )
            if not cursor.fetchone(): return jsonify({"error": "Enrollment not found"}), 404

        return jsonify({"message": "Enrollment status updated successfully"}), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()

# Delete an enrollment record
@enroll_bp.route('/<int:user_id>/<int:course_id>', methods=['DELETE'])
def delete_enrollment(user_id, course_id):
    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        query = "DELETE FROM enrollment WHERE user_id = %s AND course_id = %s"
        cursor.execute(query, (user_id, course_id))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Enrollment not found"}), 404

        return jsonify({"message": "Enrollment deleted successfully"}), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()