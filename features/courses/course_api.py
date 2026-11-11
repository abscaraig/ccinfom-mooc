from flask import Blueprint, jsonify, request
from db import get_db_connection

course_bp = Blueprint('courses', __name__)

# TODO: Fetch all available courses
@course_bp.route('/', methods=['GET'])
def get_all_courses():
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify([]) # 4. Return JSON response

# Fetch details for a specific course by ID
@course_bp.route('/<int:course_id>', methods=['GET'])
def get_course_by_id(course_id):
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify({}) # 4. Return JSON response

# TODO: Create/Add a new course

# TODO: Update course information

# TODO: Remove a course