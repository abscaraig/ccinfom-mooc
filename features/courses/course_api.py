from flask import Blueprint, jsonify, request
from db import get_db_connection
from helper import clean_text

course_bp = Blueprint('courses', __name__)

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
        return jsonify(fields), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()

# TODO: Fetch all available courses based on field_of_study
@course_bp.route('/', methods=['GET'])
def get_all_courses():
    field = clean_text(request.args.get('field_of_study'), title_case=True)
    raw_uni_id = clean_text(request.args.get('university_id'), title_case=False)
    university_id = raw_uni_id.upper() if raw_uni_id else ""

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        query = "SELECT * FROM course WHERE 1=1"
        params = []

        if field:
            query += " AND field_of_study = %s"
            params.append(field)

        if university_id:
            query += " AND UPPER(university_id) = %s"
            params.append(university_id)

        query += " ORDER BY course_id ASC"
        cursor.execute(query, tuple(params))

        records = cursor.fetchall()
        for row in records:
            for date_field in ('date_published', 'date_last_updated'):
                if row.get(date_field) is not None:
                    row[date_field] = str(row[date_field])
        return jsonify(records), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()  

# TODO: Fetch details for a specific course by ID
@course_bp.route('/<int:course_id>', methods=['GET'])
def get_course_by_id(course_id):
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        query = "SELECT * FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        record = cursor.fetchone()

        if record:
            for date_field in ('date_published', 'date_last_updated'):
                if record.get(date_field) is not None:
                    record[date_field] = str(record[date_field])
            return jsonify(record), 200
        else:
            return jsonify({"error": "Course not found"}), 404

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()

# TODO: Create/Add a new course
@course_bp.route('/', methods=['POST'])
def add_course():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request must be JSON"}), 400

    raw_uni_id = clean_text(data.get('university_id'), title_case=False)
    university_id = raw_uni_id.upper() if raw_uni_id else ""
    course_title = clean_text(data.get('course_title'), title_case=False)
    field_of_study = clean_text(data.get('field_of_study'), title_case=True)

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
        return jsonify({"message": "Course created successfully!", "course_id": new_id}), 201

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        connection.close()

# TODO: Update course information via course_id
# makes each field optional, with original values as fallbacks
@course_bp.route('/<int:course_id>', methods=['PUT'])
def update_course(course_id):
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Request must be JSON"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    try:
        query = "SELECT * FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        existing = cursor.fetchone()

        if not existing:
            return jsonify({"error": "Course not found"}), 404

        raw_uni_id = clean_text(data.get('university_id'), title_case=False)
        university_id = raw_uni_id.upper() if raw_uni_id else existing['university_id']
        course_title = clean_text(data.get('course_title'), title_case=False) or existing['course_title']
        field_of_study = clean_text(data.get('field_of_study'), title_case=True) or existing['field_of_study']

        query = """
            UPDATE course
            SET university_id = %s, course_title = %s, field_of_study = %s, date_last_updated = NOW()
            WHERE course_id = %s
        """
        cursor.execute(query, (university_id, course_title, field_of_study, course_id))
        connection.commit()

        return jsonify({"message": "Course updated successfully"}), 200

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500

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

    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()