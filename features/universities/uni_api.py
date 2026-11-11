from flask import Blueprint, jsonify, request
from db import get_db_connection

uni_bp = Blueprint('universities', __name__)

# TODO: Fetch all partner universities
@uni_bp.route('/',methods=['GET'])
def get_all_universities():
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify([]) # 4. Return JSON response

# TODO: Get details for a specific university by ID
@uni_bp.route('/<int:university_id>', methods=['GET'])
def get_university_by_id(university_id):
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify({}) # 4. Return JSON response

# TODO: Add a new university partner 

# TODO: Update university details by ID

# TODO: Remove a university partner by ID