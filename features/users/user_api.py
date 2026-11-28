from flask import Blueprint, jsonify, request
from db import get_db_connection

user_bp = Blueprint('users', __name__)

# 1. READ ALL USERS (with optional month & year filter on date_registered)
@user_bp.route('/', methods=['GET'])
def get_all_users():
    month = request.args.get('month')
    year = request.args.get('year')

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = "SELECT user_id, first_name, last_name, date_registered FROM user WHERE 1=1"
        params = []

        if month:
            query += " AND MONTH(date_registered) = %s"
            params.append(month)
        if year:
            query += " AND YEAR(date_registered) = %s"
            params.append(year)

        query += " ORDER BY user_id ASC"
        cursor.execute(query, tuple(params))
        records = cursor.fetchall()

        # Format date objects as YYYY-MM-DD strings for clean JSON serialization
        for row in records:
            if row.get('date_registered'):
                row['date_registered'] = str(row['date_registered'])

        return jsonify(records), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# 2. READ SINGLE USER BY ID
@user_bp.route('/<int:user_id>', methods=['GET'])
def get_user_by_id(user_id):
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = "SELECT user_id, first_name, last_name, date_registered FROM user WHERE user_id = %s"
        cursor.execute(query, (user_id,))
        record = cursor.fetchone()

        if not record:
            return jsonify({"error": "User not found"}), 404

        if record.get('date_registered'):
            record['date_registered'] = str(record['date_registered'])

        return jsonify(record), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()


# 3. CREATE NEW USER
@user_bp.route('/', methods=['POST'])
def add_user():
    data = request.get_json() or {}
    manual_id = data.get('user_id')
    first_name = (data.get('first_name') or '').strip()
    last_name = (data.get('last_name') or '').strip()
    date_registered = (data.get('date_registered') or '').strip()

    if not first_name or not last_name:
        return jsonify({"error": "Missing required fields: first_name and last_name"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        # Use manual user_id if provided; otherwise compute MAX(user_id) + 1
        if manual_id not in (None, ""):
            new_user_id = int(manual_id)
        else:
            cursor.execute("SELECT COALESCE(MAX(user_id), 0) + 1 FROM user")
            new_user_id = cursor.fetchone()[0]

        if date_registered:
            query = """
                INSERT INTO user (user_id, first_name, last_name, date_registered)
                VALUES (%s, %s, %s, %s)
            """
            cursor.execute(query, (new_user_id, first_name, last_name, date_registered))
        else:
            query = """
                INSERT INTO user (user_id, first_name, last_name, date_registered)
                VALUES (%s, %s, %s, CURDATE())
            """
            cursor.execute(query, (new_user_id, first_name, last_name))

        connection.commit()
        return jsonify({
            "message": "User created successfully",
            "user_id": new_user_id
        }), 201

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()


# 4. UPDATE EXISTING USER BY ID
@user_bp.route('/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    data = request.get_json() or {}
    first_name = (data.get('first_name') or '').strip()
    last_name = (data.get('last_name') or '').strip()
    date_registered = (data.get('date_registered') or '').strip()

    if not first_name or not last_name or not date_registered:
        return jsonify({"error": "Missing required fields: first_name, last_name, date_registered"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = """
            UPDATE user
            SET first_name = %s, last_name = %s, date_registered = %s
            WHERE user_id = %s
        """
        cursor.execute(query, (first_name, last_name, date_registered, user_id))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "User not found"}), 404

        return jsonify({"message": "User updated successfully"}), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()


# 5. DELETE USER BY ID (with enrollment dependency check)
@user_bp.route('/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Prevent deleting a user who still has enrollment records
        cursor.execute("SELECT COUNT(*) AS count FROM enrollment WHERE user_id = %s", (user_id,))
        result = cursor.fetchone()
        if result and result['count'] > 0:
            return jsonify({
                "error": "Cannot delete user with existing enrollment records."
            }), 409

        cursor.execute("DELETE FROM user WHERE user_id = %s", (user_id,))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "User not found"}), 404

        return jsonify({"message": "User deleted successfully"}), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()


# 6. COURSE COMPLETION REPORT (Filtered by Year on completion date)
@user_bp.route('/reports/course-completion', methods=['GET'])
def course_completion_report():
    year = request.args.get('year')

    if not year:
        return jsonify({"error": "Missing required query parameter: year"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # NOTE: Confirm with Abby's createMOOC.sql whether the column is named
        # `date_complete` or `date_completed` once she pushes!
        query = """
            SELECT
                c.course_id,
                c.course_title,
                COUNT(e.enrollment_id) AS total_completed
            FROM enrollment e
            JOIN user u ON e.user_id = u.user_id
            JOIN course c ON e.course_id = c.course_id
            WHERE e.completion_status = 'Completed'
              AND YEAR(e.date_complete) = %s
            GROUP BY c.course_id, c.course_title
            ORDER BY total_completed DESC, c.course_title ASC
        """
        cursor.execute(query, (year,))
        report_data = cursor.fetchall()

        return jsonify(report_data), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()