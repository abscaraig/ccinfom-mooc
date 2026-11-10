import mysql.connector
from config import Config

# the function to use in course_api.py, enroll_api.py, etc. to establish and return a connection to the MySQL database
def get_db_connection(): # using credentials loaded from config.py
    connection = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=Config.MYSQL_DB,
        port=Config.MYSQL_PORT
    )
    return connection