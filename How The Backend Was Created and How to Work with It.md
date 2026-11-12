# How Our MOOC Backend Was Built (From Scratch to API Templates)

To understand how our backend works, it helps to look at the exact order it was put together. Every file depends on the one created right before it—starting from the raw database all the way to the API templates you will be editing.

---

## 1. First Came `createMOOC` (The Database)

Everything started with the database itself. Before writing a single line of Python, **`createMOOC`** was created and run in MySQL to build our `mooc` database and define its four core tables: `Users`, `Courses`, `Universities`, and `Enrollments`. Without these tables existing first, our Python code wouldn't have anywhere to store or fetch data.

---

## 2. Next Came `requirements.txt` and `.env` (Tools & Secret Passwords)

Once the database existed, we needed a way for Python to talk to it—and a safe place to store our local MySQL passwords:

* **`requirements.txt` was created** so everyone on the team installs the exact same Python libraries (`Flask` for the web server, `mysql-connector-python` to connect to MySQL, and `python-dotenv` to load secret variables) using `pip install -r requirements.txt`.
* **The `.env` file came next.** To connect to our local MySQL servers and query with the local copy of our database, `mysql-connector-python` requires logging in using our credentials. And since each of us might have a different MySQL username, password, or port on our own laptops, we put those credentials inside a local `.env` file. This `.env` should be listed in `.gitignore` so that Git ignores it i.e. your personal database password never gets uploaded to GitHub. Finally, `python-dotenv` allows us to use `.env` to load our credentials as usable values for `mysql-connector-python` methods.

---

## 3. Then Came `config.py` (Reading the `.env` Settings)

Having a `.env` file doesn't do anything on its own until Python reads it. That is why **`config.py`** was built next to act as a central settings box for the entire app:

```python
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', '')
    MYSQL_DB = os.getenv('MYSQL_DB', 'mooc')
    MYSQL_PORT = int(os.getenv('MYSQL_PORT', 3306))
    SECRET_KEY = os.getenv('SECRET_KEY', 'secret-key')
```

### What each part of `config.py` does:
* **`load_dotenv()`**: Finds your `.env` file and loads all your credentials into Python's memory.
* **`class Config:`**: Bundles all database settings into one tidy object so other files can import them easily.
* **`os.getenv('KEY', 'default')`**: Grabs a value from your `.env` file. If you left a line blank or forgot to add it, it safely falls back to the default value (like `'localhost'` or `'mooc'`).
* **`int(os.getenv('MYSQL_PORT', 3306))`**: Everything inside a `.env` file is read as plain text (`str`), even numbers. Wrapping it in `int()` turns `'3306'` into the real integer `3306` that MySQL requires.

---

## 4. After That Came `db.py` (The Reusable Database Connection)

Now that `config.py` had our credentials ready, **`db.py`** was created next so nobody has to type login code over and over again.

`db.py` imports `Config` and defines one helper function called `get_db_connection()`. Whenever any teammate needs to read, insert, update, or delete records in MySQL, they simply call `get_db_connection()` to open a live connection to the database.

Without `db.py`, every time we need to send a query to MySQL, the code would be hardcoded like `conn = mysql.connector.connect(MYSQL_HOST='localhost', MYSQL_USER='root', MYSQL_PASSWORD='my_password', MYSQL_DB='mooc', MYSQL_PORT='3306', SECRET_KEY='secret-key')`.  Furthermore, without `.env` and `python-dotenv`, we would each need to rewrite our credentials every time someone else pushes to the repo with their credentials.

---

## 5. Next Came `app.py` (The Central Web Server & Blueprints)

With the database connection ready, **`app.py`** was built to launch our Flask web server and connect all the pieces together:

```python
from flask import Flask, send_from_directory
from config import Config

app = Flask(__name__, static_folder='static', static_url_path='')
app.config.from_object(Config)

# import and register each feature
try:
    from features.users.user_api import user_bp
    app.register_blueprint(user_bp, url_prefix='/api/users')
    print("Loaded Users API\n")
except ModuleNotFoundError:
    print("Not Found: Users API\n")

# (... repeats for Courses, Universities, and Enrollments ...)

# connection to frontend
@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

# main function
if __name__ == '__main__':
    print("\nStarting MOOC Management System")
    app.run(debug=True)
```

### What each part of `app.py` does:
* **`app = Flask(__name__, static_folder='static', static_url_path='')`**: Starts up the main Flask app and points it to the `static/` folder where our frontend HTML, CSS, and JavaScript files live.
* **`app.config.from_object(Config)`**: Loads our settings from `config.py` into the Flask application.
* **Registering Blueprints (`app.register_blueprint(...)`)**: If all four of us coded inside `app.py`, we would constantly overwrite each other's work on GitHub. Instead, `app.py` acts like a traffic cop and splits the backend into **four separate mini-apps (Blueprints)**, each with its own base URL:

| Feature | File Location | Blueprint Name | Base URL Prefix |
| :--- | :--- | :--- | :--- |
| **Users** | `features/users/user_api.py` | `user_bp` | `/api/users` |
| **Courses** | `features/courses/course_api.py` | `course_bp` | `/api/courses` |
| **Universities** | `features/universities/uni_api.py` | `uni_bp` | `/api/universities` |
| **Enrollments** | `features/enrollments/enroll_api.py` | `enroll_bp` | `/api/enrollments` |

* *How it routes requests:* When someone visits `GET /api/courses/5`, `app.py` recognizes `/api/courses` and forwards `/5` straight to `course_api.py`.
* **`try ... except ModuleNotFoundError:`**: A built-in safety net. If one teammate's file isn't created or ready yet, `app.py` catches the error, prints `"Not Found"` in the terminal, and keeps the server running instead of crashing.
* **`@app.route('/')` & `serve_index()`**: When someone visits the main homepage (`http://localhost:5000/`), Flask serves `index.html` from the `static/` folder.
* **`if __name__ == '__main__': app.run(debug=True)`**: Starts the server when you run `python app.py`. `debug=True` automatically restarts the server whenever you save a file and shows helpful error messages if something goes wrong.

---

## 6. Finally Came the API Templates (`*_api.py`) — Where You Come In!

Last in the timeline, the four feature templates (`user_api.py`, `course_api.py`, `uni_api.py`, and `enroll_api.py`) were created so each of us has a dedicated file to work in. Every route inside these files follows the exact same starter structure:

```python
@course_bp.route('/', methods=['GET'])
def get_all_courses():
    # 1. Connect to MySQL server using get_db_connection()
    # 2. Execute SQL query
    # 3. Close database connection
    return jsonify([]) # 4. Return JSON response
```

### Why the templates are written like this:
* **`@course_bp.route(...)`**: Tells Flask which URL and HTTP method (`GET`, `POST`, `PUT`, `DELETE`) triggers the function directly underneath it.
* **`return jsonify([])`**: Flask crashes with a `TypeError` if a route function finishes without returning a response. Keeping this placeholder `return` at the bottom ensures our server runs smoothly right now even before SQL queries are added.
* **`request`**: Already imported at the top of every template so you can read JSON input sent by the frontend using `data = request.get_json()` during `POST` and `PUT` requests.

### Example: Filling In Your Assigned Route
When you implement your routes, replace the numbered comments and placeholder `return` with your real MySQL steps:

```python
@course_bp.route('/<int:course_id>', methods=['GET'])
def get_course_by_id(course_id):
    # 1. Connect to MySQL server using get_db_connection()
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)  # dictionary=True formats SQL rows as JSON-ready dictionaries

    # 2. Execute SQL query (use %s placeholders to prevent SQL injection)
    cursor.execute("SELECT * FROM Courses WHERE course_id = %s", (course_id,))
    course = cursor.fetchone()

    # 3. Close cursor and database connection BEFORE returning
    cursor.close()
    conn.close()

    # 4. Return JSON response
    if not course:
        return jsonify({"error": "Course not found"}), 404
    return jsonify(course), 200
```

---

## Quick Reminders Before Pushing to GitHub

1. **Always close connections before `return`:** Python exits a function immediately when it hits `return`. Anything after `return` will never execute.
2. **Always run `conn.commit()` when changing data:** `SELECT` queries only read data, so they don't need a commit. For `INSERT`, `UPDATE`, or `DELETE`, you must call `conn.commit()` or MySQL will discard your changes.
3. **Match URL variable names:** If a route says `/<int:uni_id>`, the function parameter directly below it must also be named `uni_id` (`def get_university_by_id(uni_id):`), otherwise Flask will throw a `TypeError`.
4. **Stay in your own feature folder:** Only edit your assigned file inside `features/<module>/` so we never run into Git merge conflicts.

## MySQL Python Connector Documentation Link
https://dev.mysql.com/doc/connector-python/en/
