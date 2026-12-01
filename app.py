from flask import Flask, send_from_directory # core functions to be used
from config import Config # access to database credentials

app = Flask(__name__, static_folder='static', static_url_path='') # main web application instance
app.config.from_object(Config)

# import and register each feature
try:
    from features.user_api import user_bp
    app.register_blueprint(user_bp, url_prefix='/api/users')
    print("Loaded Users API\n")
except ModuleNotFoundError:
    print("Not Found: Users API\n")

try:
    from features.course_api import course_bp
    app.register_blueprint(course_bp, url_prefix='/api/courses')
    print("Loaded Courses API\n")
except ModuleNotFoundError:
    print("Not Found: Courses API\n")

try:
    from features.uni_api import uni_bp
    app.register_blueprint(uni_bp, url_prefix='/api/universities')
    print("Loaded Universities API\n")
except ModuleNotFoundError:
    print("Not Found: Universities API\n")

try:
    from features.enroll_api import enroll_bp
    app.register_blueprint(enroll_bp, url_prefix='/api/enrollments')
    print("Loaded Enrollments API\n")
except ModuleNotFoundError:
    print("Not Found: Enrollments API\n")

try:
    from features.reports import reports_bp
    app.register_blueprint(reports_bp, url_prefix='/api/reports')
    print("Loaded Reports API\n")
except ModuleNotFoundError:
    print("Not Found: Reports API\n")

# connection to frontend
@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

# main function
if __name__ == '__main__':
    print("\nStarting MOOC Management System")
    app.run(debug=True)