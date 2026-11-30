import mysql.connector
from flask import Blueprint, jsonify, request
from db import get_db_connection
from helper import clean_text

uni_bp = Blueprint('universities', __name__)

# TODO: Fetch universities for dropdown
@uni_bp.route('/filters',methods=['GET'])
def get_university_filters():
    # 1. Connect to MySQL server using get_db_connection()
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try: # 2. Execute SQL query
        cursor.execute("SELECT DISTINCT municipality FROM university ORDER BY municipality ASC")
        municipalities = [row['municipality'] for row in cursor.fetchall()]

        cursor.execute("SELECT DISTINCT region FROM university ORDER BY region ASC")
        regions = [row['region'] for row in cursor.fetchall()]

        return jsonify({
            "municipalities": municipalities,
            "regions": regions
        }), 200

    except mysql.connector.Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500

    finally: # 3. Close database connection
        cursor.close()
        connection.close()

# TODO: List all universities or filter by municipality and/or region
@uni_bp.route('/', methods=['GET'])
def get_all_universities():
    municipality = clean_text(request.args.get('municipality'), title_case=True)
    region = clean_text(request.args.get('region'), title_case=False)

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
            SELECT university_id, university_name, municipality, region
            FROM university
            WHERE 1=1
        """
        params = []

        if municipality:
            query += " AND LOWER(municipality) = LOWER(%s)"
            params.append(municipality)

        if region:
            query += " AND LOWER(region) = LOWER(%s)"
            params.append(region.upper())

        query += " ORDER BY university_name ASC"
        cursor.execute(query, params)
        universities = cursor.fetchall()
        return jsonify(universities), 200

    except mysql.connector.Error as err:
        return jsonify({"error": f"Database error: {err}"}), 500

    finally:
        cursor.close()
        connection.close()
    
# TODO: Get details for a specific university by ID
@uni_bp.route('/<string:university_id>', methods=['GET'])
def get_university_by_id(university_id):
    uni_key = (clean_text(university_id, title_case=False) or "").upper()

    # 1. Connect to MySQL server using get_db_connection()
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try: # 2. Execute SQL query
        query = """
            SELECT university_id, university_name, municipality, region
            FROM university
            WHERE UPPER(university_id) = %s
        """
        cursor.execute(query, (uni_key,))
        university = cursor.fetchone()

        if university: # 4. Return JSON response
            return jsonify(university), 200
        else:
            return jsonify({"error": "University not found"}), 404

    except mysql.connector.Error as err:
        return jsonify({"error": f"Database error: {err}"}),500

    finally: # 3. Close database connection
        cursor.close()
        connection.close()

# TODO: Add a new university partner 
@uni_bp.route('/', methods=['POST'])
def add_university():
    data = request.get_json(silent=True)
    if not data: return jsonify({"error": "Request must be JSON"}),400

    university_id = (clean_text(data.get('university_id'), title_case=False) or "").upper()
    university_name = clean_text(data.get('university_name'), title_case=False)
    municipality = clean_text(data.get('municipality'), title_case=True)
    region = (clean_text(data.get('region'), title_case=False) or "").upper()

    if not university_id or not university_name or not municipality or not region:
        return jsonify({"error": "Missing required fields"}), 400

    if len(university_id) > 6:
        return jsonify({"error": "university_id must be 6 characters or fewer"}), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT university_id FROM university WHERE UPPER(university_id) = %s",
            (university_id,)
            )
        if cursor.fetchone():
            return jsonify({"error": "University ID already exists"}), 409

        insert_query = """
            INSERT INTO university (university_id, university_name, municipality, region)
            VALUES (%s, %s, %s, %s)
        """
        cursor.execute(insert_query, (university_id, university_name, municipality, region))
        connection.commit()

        return jsonify({
            "message": "University added successfully",
            "university_id": university_id
        }), 201

    except mysql.connector.IntegrityError:
        connection.rollback()
        return jsonify({"error": "University ID already exists"}), 409

    except mysql.connector.Error as err:
        connection.rollback()
        return jsonify({"error": f"Database error: {err}"}), 500

    finally:
        cursor.close()
        connection.close()

# TODO: Update university details by ID
@uni_bp.route('/<string:university_id>', methods=['PUT'])
def update_university(university_id):
    data = request.get_json(silent=True)
    if not data: return jsonify({"error": "Request must be JSON"}),400

    uni_key = (clean_text(university_id, title_case=False) or "").upper()

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM university WHERE UPPER(university_id) = %s",
            (uni_key,)
        )
        existing = cursor.fetchone()

        if not existing: return jsonify({"error": "University not found"}), 404

        university_name = clean_text(data.get('university_name'), title_case=False) or existing['university_name']
        municipality = clean_text(data.get('municipality'), title_case=True) or existing['municipality']
        region = (clean_text(data.get('region'), title_case=False) or "").upper() or existing['region']

        update_query = """
            UPDATE university
            SET university_name = %s, municipality = %s, region = %s
            WHERE university_id = %s
        """
        cursor.execute(
            update_query,
            (university_name, municipality, region, existing['university_id'])
        )
        connection.commit()

        return jsonify({
            "message": "University updated successfully",
            "university_id": existing['university_id']
        }), 200

    except mysql.connector.Error as err:
        connection.rollback()
        return jsonify({"error": f"Database error: {err}"}), 500

    finally:
        cursor.close()
        connection.close()

# TODO: Remove a university partner by ID
@uni_bp.route('/<string:university_id>', methods=['DELETE'])
def delete_university(university_id):
    uni_key = (clean_text(university_id, title_case=False) or "").upper()
    
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT university_id FROM university WHERE UPPER(university_id) = %s",
            (uni_key,)
        )
        existing = cursor.fetchone()
        if not existing: return jsonify({"error": "University not found"}), 404

        cursor.execute(
            "SELECT COUNT(*) AS course_count FROM course WHERE university_id = %s",
            (existing['university_id'],)
        )
        num_rows = cursor.fetchone()
        if num_rows and num_rows['course_count'] > 0:
            return jsonify({"error": "Cannot delete university because it has existing course offerings"}), 400

        cursor.execute(
            "DELETE FROM university WHERE university_id = %s",
            (existing['university_id'],)
        )
        connection.commit()

        return jsonify({"message": "University deleted successfully"}), 200

    except mysql.connector.Error as err:
        connection.rollback()
        return jsonify({"error": f"Database error: {err}"}), 500
    
    finally:
        cursor.close()
        connection.close()