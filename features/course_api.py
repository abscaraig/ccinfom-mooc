from flask import Blueprint, jsonify, request
from db import get_db_connection
from helper import clean_text, stringify_dates

course_bp = Blueprint('courses', __name__)

@course_bp.route('/fields', methods=['GET'])
def get_fields():
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = "SELECT DISTINCT field_of_study FROM course ORDER BY field_of_study ASC"
        cursor.execute(query)
        rows = cursor.fetchall()

        fields = [row['field_of_study'] for row in rows]
        return jsonify(fields), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor: cursor.close()
        if connection: connection.close()

@course_bp.route('/', methods=['GET'])
def get_all_courses():
    raw_field = request.args.get('field_of_study')
    raw_uni_id = request.args.get('university_id')

    field = clean_text(raw_field, title_case=True) if raw_field else ""
    university_id = (clean_text(raw_uni_id, title_case=False) or "").upper()

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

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
        stringify_dates(records, ('date_published', 'date_last_updated'))
        return jsonify(records), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor: cursor.close()
        if connection: connection.close()

@course_bp.route('/<int:course_id>', methods=['GET'])
def get_course_by_id(course_id):
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = "SELECT * FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        record = cursor.fetchone()

        if record:
            stringify_dates([record], ('date_published', 'date_last_updated'))
            return jsonify(record), 200
        else:
            return jsonify({"error": "Course not found"}), 404

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor: cursor.close()
        if connection: connection.close()

@course_bp.route('/', methods=['POST'])
def add_course():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request must be JSON"}), 400

    university_id = (clean_text(data.get('university_id'), title_case=False) or "").upper()
    course_title = clean_text(data.get('course_title'), title_case=False) or ""
    field_of_study = clean_text(data.get('field_of_study'), title_case=True) or ""

    if not university_id or not course_title or not field_of_study:
        return jsonify({"error": "Missing required data"}), 400

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO course (university_id, course_title, field_of_study, date_published, date_last_updated)
            VALUES (%s, %s, %s, CURDATE(), NOW())
        """

        cursor.execute(query, (university_id, course_title, field_of_study))
        connection.commit()

        return jsonify({"message": "Course created successfully!", "course_id": cursor.lastrowid}), 201

    except Exception as e:
        if connection:
            connection.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor: cursor.close()
        if connection: connection.close()


@course_bp.route('/<int:course_id>', methods=['PUT'])
def update_course(course_id):
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request must be JSON"}), 400

    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = "SELECT * FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        existing = cursor.fetchone()

        if not existing:
            return jsonify({"error": "Course not found"}), 404

        cleaned_uni = clean_text(data.get('university_id'), title_case=False)
        university_id = (cleaned_uni.upper() if cleaned_uni else existing['university_id'])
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
        if connection:
            connection.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor: cursor.close()
        if connection: connection.close()

@course_bp.route('/<int:course_id>', methods=['DELETE'])
def delete_course(course_id):
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        query = "DELETE FROM course WHERE course_id = %s"
        cursor.execute(query, (course_id,))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({"error": "Course not found"}), 404
        else:
            return jsonify({"message": "Course deleted successfully"}), 200

    except Exception as e:
        if connection: connection.rollback()
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor: cursor.close()
        if connection: connection.close()