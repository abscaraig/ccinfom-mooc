import mysql.connector
from flask import Blueprint, jsonify, request
from db import get_db_connection

course_bp = Blueprint('courses', __name__)

# reusable helper to normalize text inputs for field_of_study
def normalize_field(text):
    return " ".join(str(text).split()).title()

# get distinct fields of study for dropdown
@course_bp.route('/fields', methods=['GET'])
def get_fields():
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        query = "SELECT DISTINCT field_of_study FROM course ORDER BY field_of_study ASC"
        cursor.execute(query)
        rows = cursor.fetchall()

        fields = [row['field_of_study'] for row in rows]
        return jsonify(fields),200
    
    except mysql.connector.Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500
    
    finally:
        cursor.close()
        connection.close()

# TODO: Fetch all available courses based on field_of_study
@course_bp.route('/', methods=['GET'])
def get_all_courses():
    # 1. Connect to MySQL server using get_db_connection()
    field_of_study = request.args.get('field_of_study')

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        # 2. Execute SQL query
        if field_of_study:
            query = "SELECT * FROM course WHERE field_of_study = %s"
            cursor.execute(query, (normalize_field(field_of_study),))
        else:
            query = "SELECT * FROM course"
            cursor.execute(query)

        records = cursor.fetchall()
        return jsonify(records),200 # 4. Return JSON response
    
    except mysql.connector.Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500

    finally:  # 3. Close database connection
        cursor.close()
        connection.close()    

# TODO: Fetch details for a specific course by ID
@course_bp.route('/<int:course_id>', methods=['GET'])
def get_course_by_id(course_id):
    # 1. Connect to MySQL server using get_db_connection()
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        # 2. Execute SQL query
        query = "SELECT * FROM course WHERE course_id = %s"
        cursor.execute(query,(course_id,))
        record = cursor.fetchone()

        if record:
            return jsonify(record), 200
        else:
            return jsonify({"error": "Course not found"}), 404
        
    except mysql.connector.Error as err:
            return jsonify({"error": f"Database error: {err}"}), 500

    finally:  # 3. Close database connection
        cursor.close()
        connection.close()

# TODO: Create/Add a new course
@course_bp.route('/', methods=['POST'])
def add_course():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request must be JSON"}),400

    raw_uni = data.get('university_id')
    university_id = raw_uni.strip() if isinstance(raw_uni, str) else None

    raw_title = data.get('course_title')
    course_title = raw_title.strip() if isinstance(raw_title, str) else None

    raw_field = data.get("field_of_study")
    field_of_study = normalize_field(raw_field) if isinstance(raw_field, str) else None

    if not university_id or not course_title or not field_of_study:
        return jsonify({"error": "Missing required data"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        query = """
            INSERT INTO course (university_id, course_title, field_of_study, date_published, date_last_updated)
            VALUES (%s, %s, %s, CURDATE(), NOW())
        """

        cursor.execute(query, (university_id, course_title, field_of_study))
        connection.commit()

        new_id = cursor.lastrowid
        return jsonify({"message": "Course created successfully!", "course_id": new_id}),201

    except mysql.connector.IntegrityError:
        connection.rollback()
        return jsonify({"error": "University does not exist"}), 400
    
    except mysql.connector.Error as err:
        connection.rollback()
        return jsonify({"error": f"Database error: {err}"}), 500
        
    finally:
        cursor.close()
        connection.close()

# TODO: Update course information via course_id
# makes each field optional, with original values as fallbacks
@course_bp.route('/<int:course_id>', methods=['PUT'])
def update_course(course_id):
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request must be JSON"}),400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        # verify if course exists
        query = "SELECT * FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        existing = cursor.fetchone()

        if not existing:
            return jsonify({"error": "Course not found"}),404
        else: # use new values if provided, otherwise keep original values
            new_uni = data.get('university_id')
            university_id = new_uni.strip() if isinstance(new_uni, str) and new_uni.strip() else existing['university_id']

            new_title = data.get('course_title')
            course_title = new_title.strip() if isinstance(new_title, str) and new_title.strip() else existing['course_title']

            new_field = data.get("field_of_study")
            normalized_new_field = normalize_field(new_field) if isinstance(new_field, str) else ""
            field_of_study = normalized_new_field if normalized_new_field else existing['field_of_study']

            query = """
                UPDATE course
                SET university_id = %s, course_title = %s, field_of_study = %s, date_last_updated = NOW()
                WHERE course_id = %s
            """
            cursor.execute(query, (university_id, course_title, field_of_study, course_id))
            connection.commit()

            return jsonify({"message": "Course updated successfully"}), 200

    except mysql.connector.IntegrityError:
        connection.rollback()
        return jsonify({"error": "University does not exist"}), 400
        
    except mysql.connector.Error as err:
        connection.rollback()
        return jsonify({"error": f"Database error: {err}"}), 500
            
    finally:
        cursor.close()
        connection.close()

# TODO: Remove a course
@course_bp.route('/<int:course_id>', methods=['DELETE'])
def delete_course(course_id):
    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = "DELETE FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Course not found"}), 404
        else: 
            return jsonify({"message": "Course deleted successfully"}), 200

    except mysql.connector.Error as err:
        connection.rollback()
        return jsonify({"error": f"Database error: {err}"}), 500
    
    finally:
        cursor.close()
        connection.close()