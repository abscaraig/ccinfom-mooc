from flask import Blueprint, jsonify, request
from db import get_db_connection

enroll_bp = Blueprint('enrollments', __name__)

# TODO: Fetch all course enrollments across the system
@enroll_bp.route('/', methods=['GET'])
def get_all_enrollments():
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection

    status_filter = request.args.get('status')

    connection = get_db_connection()
    cursor = connection.cursor(dictionary = True)

    try:
        if status_filter:
            query = "SELECT * FROM enrollment WHERE completion_status = %s"
            cursor.execute(query, (status_filter,))
        else:
            query = "SELECT * FROM enrollment"
            cursor.execute(query)

        records = cursor.fetchall()
        for row in records:
            for field in ('date_enrolled', 'date_last_active', 'date_complete'):
                if row.get(field) is not None:
                    row[field] = str(row[field])

        return jsonify(records),200 # 4. Return JSON response

    except Exception as e:
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()

# TODO: Fetch all courses a specific user is enrolled in via user id
@enroll_bp.route('/user/<int:user_id>', methods=['GET'])
def get_user_enrollments(user_id):
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = "SELECT * FROM enrollment WHERE user_id = %s"
        cursor.execute(query, (user_id,))
        records = cursor.fetchall()

        if records:
            for row in records:
                for field in ('date_enrolled', 'date_last_active', 'date_complete'):
                    if row.get(field) is not None:
                        row[field] = str(row[field])
            return jsonify(records),200 # 4. Return JSON response
        else:
            return jsonify({"error": "Enrollment not found"}),404 # 4. Return JSON response
    
    except Exception as e:
        return jsonify({"error": str(e)}), 400

    finally:
        cursor.close()
        connection.close()

# TODO: Enroll a user into a course
@enroll_bp.route('/', methods=['POST'])
def add_enrollment():
    data = request.get_json(silent=True)
    if not data: return jsonify({"error": "Request must be JSON"}),400

    user_id = data.get('user_id')
    course_id =data.get('course_id')

    status = data.get('completion_status','In Progress')

    if not user_id or not course_id:
        return jsonify({"error": "Missing required fields"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = "INSERT INTO enrollment (user_id, course_id, completion_status, date_enrolled, date_last_active)" \
        "VALUES (%s, %s, %s, CURDATE(), CURDATE())"

        cursor.execute(query, (user_id, course_id, status))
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

# TODO: Update enrollment status via user id
@enroll_bp.route('/<int:user_id>/<int:course_id>', methods=['PUT'])
def update_enrollment_status(user_id, course_id):
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request must be JSON"}), 400

    new_status = data.get('completion_status')

    if not new_status:
        return jsonify({"error": "Missing required field: completion_status"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = "UPDATE enrollment SET completion_status = %s, date_last_active = CURDATE() WHERE user_id = %s AND course_id = %s"
        cursor.execute(query, (new_status, user_id, course_id))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Enrollment not found"}), 404

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400
    
    finally:
        cursor.close()
        connection.close()

    return jsonify({"message": "Enrollment status updated successfully"}), 200

# TODO: Delete an enrollment record
@enroll_bp.route('/<int:user_id>/<int:course_id>', methods=['DELETE'])
def delete_enrollment(user_id, course_id): 
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = "DELETE FROM enrollment WHERE user_id = %s AND course_id = %s"
        cursor.execute(query, (user_id, course_id))
        connection.commit()

        if cursor.rowcount == 0: return jsonify({"error": "Enrollment not found"}), 404

        return jsonify({"message": "Enrollment deleted successfully"}), 200
    
    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 400
        
    finally:
        cursor.close()
        connection.close()

@enroll_bp.route('/reports/topic-trend', methods=['GET'])
def topic_trend_report():

    month = request.args.get('month')
    year = request.args.get('year')

    if not month or not year:
        return jsonify({"error": "Missing required query parameters: month and year"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
            SELECT c.course_id, c.course_title, COUNT(e.user_id) AS enrollment_count 
            FROM enrollment e
            JOIN course c ON e.course_id = c.course_id  
            WHERE e.completion_status = 'Completed' AND MONTH(e.date_complete) = %s AND YEAR(e.date_complete) = %s
            GROUP BY c.course_id, c.course_title
        """
        cursor.execute(query, (month, year))
        report_data = cursor.fetchall()

        return jsonify(report_data), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400
            
    finally:
        cursor.close()
        connection.close()