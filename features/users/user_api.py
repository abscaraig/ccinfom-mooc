from flask import Blueprint, jsonify, request
from db import get_db_connection

user_bp = Blueprint('users', __name__)

# TODO: Fetch and return a list of all users
@user_bp.route('/', methods=['GET'])
def get_all_users():
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify([]) # 4. Return JSON response

# TODO: Fetch a single user's profile by ID
@user_bp.route('/<int:user_id>', methods=['GET'])
def get_user_by_id(user_id):
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify({}) # 4. Return JSON response

# TODO: Create a new user

# TODO: Update an existing user's information by ID

# TODO: Remove a user from the system by ID