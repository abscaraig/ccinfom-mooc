import os
from dotenv import load_dotenv # imports python-dotenv package to use this function that searches for .env file

load_dotenv() # and loads the contained credentials as environment variables

class Config: # to bundle database settings into one object, default variables included
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', '')
    MYSQL_DB = os.getenv('MYSQL_DB', 'mooc')
    MYSQL_PORT = int(os.getenv('MYSQL_PORT', 3306)) # type casting because .env variables are loaded as strings
    SECRET_KEY = os.getenv('SECRET_KEY', 'secret-key')