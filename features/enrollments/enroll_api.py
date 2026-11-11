from flask import Blueprint, jsonify, request
from db import get_db_connection

enroll_bp = Blueprint('enrollments', __name__)

# TODO: Fetch all course enrollments across the system
@enroll_bp.route('/', methods=['GET'])
def get_all_enrollments():
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify([]) # 4. Return JSON response

# TODO: Fetch all courses a specific user is enrolled in via user id
@enroll_bp.route('/user/<int:user_id>', methods=['GET'])
def get_user_enrollments(user_id):
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify({}) # 4. Return JSON response

# TODO: Enroll a user into a course

# TODO: Update enrollment status via user id

# TODO: Delete an enrollment record