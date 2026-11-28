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

    query = "SELECT DISTINCT field_of_study FROM course ORDER BY field_of_study ASC"
    cursor.execute(query)
    rows = cursor.fetchall()

    cursor.close()
    connection.close()

    fields = [row['field_of_study'] for row in rows]
    return jsonify(fields),200

# TODO: Fetch all available courses based on field_of_study
@course_bp.route('/', methods=['GET'])
def get_all_courses():
    # 1. Connect to MySQL server using get_db_connection()

    field_of_study = request.args.get('field_of_study')

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    # 2. Execute SQL query

    if field_of_study:
        query = "SELECT * FROM course WHERE field_of_study = %s"
        cursor.execute(query, (normalize_field(field_of_study),))
    else:
        query = "SELECT * FROM course"
        cursor.execute(query)

    records = cursor.fetchall()

    # 3. Close database connection
    
    cursor.close()
    connection.close()
        
    return jsonify(records),200 # 4. Return JSON response

# TODO: Fetch details for a specific course by ID
@course_bp.route('/<int:course_id>', methods=['GET'])
def get_course_by_id(course_id):
    # 1. Connect to MySQL server using get_db_connection()

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    # 2. Execute SQL query

    query = "SELECT * FROM course WHERE course_id = %s"
    cursor.execute(query,(course_id,))
    record = cursor.fetchone()

    # 3. Close database connection

    cursor.close()
    connection.close()

    # 4. Return JSON response

    if record:
        return jsonify(record),200
    else:
        return jsonify({"error": "Course not found"}),404

# TODO: Create/Add a new course
@course_bp.route('/', methods=['POST'])
def add_course():

    data = request.get_json()

    university_id = data.get('university_id')
    course_title = data.get('course_title')

    raw_field = data.get('field_of_study')
    field_of_study = normalize_field(raw_field) if raw_field else None

    connection = get_db_connection()
    cursor = connection.cursor()

    query = """
        INSERT INTO course (university_id, course_title, field_of_study, date_published, date_last_updated)
        VALUES (%s, %s, %s, CURDATE(), NOW())
    """

    cursor.execute(query, (university_id, course_title, field_of_study))
    connection.commit()

    new_id = cursor.lastrowid

    cursor.close()
    connection.close()

    return jsonify({"message": "Course created successfully!", "course_id": new_id}),201

# TODO: Update course information via course_id
# makes each field optional, with original values as fallbacks
@course_bp.route('/<int:course_id>', methods=['PUT'])
def update_course(course_id):
    data = request.get_json()

    if not data:
        return jsonify({"error": "Request must be JSON"}),400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    # verify if course exists
    query = "SELECT course_id FROM course WHERE course_id = %s"
    cursor.execute(query, (course_id,))
    existing = cursor.fetchone()

    if not existing:
        cursor.close()
        connection.close()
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

        cursor.close()
        connection.close()
        return jsonify({"message": "Course updated successfully"}), 200

# TODO: Remove a course
@course_bp.route('/<int:course_id>', methods=['DELETE'])
def delete_course(course_id):
    connection = get_db_connection()
    cursor = connection.cursor()

    query = "DELETE FROM course WHERE course_id = %s"
    cursor.execute(query, (course_id,))
    connection.commit()

    rows_deleted = cursor.rowcount

    cursor.close()
    connection.close()

    if rows_deleted == 0:
        return jsonify({"error": "Course not found"}), 404
    else:
        return jsonify({"message": "Course deleted successfuly"}), 200