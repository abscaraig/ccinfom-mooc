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

    query = "INSERT INTO course (university_id, course_title, field_of_study, date_published, date_last_updated)" \
    "VALUES (%s, %s, %s, CURDATE(), NOW())"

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
    
    university_id = data.get('university_id')
    course_title = data.get('course_title')
    
    raw_field = data.get('field_of_study')
    field_of_study = normalize_field(raw_field) if raw_field else None

    connection = get_db_connection()
    cursor = connection.cursor()
    
    # verify if course exists
    query = "SELECT course_id FROM course WHERE course_id = %s"
    cursor.execute(query, (university_id, course_title, field_of_study))
    existing = cursor.fetchone()

    if not existing:
        return jsonify({"error": "Course not found"}),404
    else:
        query = "UPDATE course" \
        "SET university_id = %s, course_title = %s, field_of_study = %s, date_last_updated = NOW()" \
        "WHERE course_id = %s"

# TODO: Remove a course