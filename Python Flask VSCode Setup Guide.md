# Team Setup Guide

This guide will walk you through setting up your local development environment using VS Code, Python virtual environments, and local MySQL configurations.

## Prerequisites

Before getting started, make sure you have the following installed on your computer:

* [**Python 3.10+**](https://www.python.org/downloads/) — *Crucial: Check **"Add python.exe to PATH"** during installation.*

* [**Git**](https://git-scm.com/downloads)

* [**VS Code**](https://code.visualstudio.com/)

* [**MySQL Server & Workbench**](https://dev.mysql.com/downloads/workbench/)

## Step-by-Step Local Setup

### Step 1: Accept GitHub Invite & Clone the Repository

1. Check your email or visit [github.com/notifications](https://github.com/notifications) to accept the project invitation.

2. Open **VS Code**.

3. Open the Command Palette using `Ctrl + Shift + P` (or `Cmd + Shift + P` on macOS).

4. Type **`Git: Clone`** and press **Enter**.

5. Paste the repository URL and choose a local directory (e.g., your Desktop).

6. When prompted by VS Code, click **Open** to open the cloned project workspace.

### Step 2: Create Your Local Virtual Environment (`.venv`)

1. Open the integrated terminal in VS Code using `` Ctrl + ` `` or going to **Terminal > New Terminal**.

2. Make sure you are in the project root directory, then run:

```
python -m venv .venv
```

*(This creates an isolated `.venv` folder for your local project dependencies.)*

### Step 3: Select Python Interpreter & Activate `.venv`

1. Open the Command Palette (`Ctrl + Shift + P`).

2. Search for **`Python: Select Interpreter`** and hit **Enter**.

3. Choose the option containing **`.venv`** (e.g., `.\.venv\Scripts\python.exe`).

4. Close your current terminal tab and open a **New Terminal** (`Terminal > New Terminal`).

5. Verify that **`(.venv)`** appears at the front of your terminal command prompt line.

> ⚠️ **PowerShell Execution Policy Fix (Windows):**
>
> If PowerShell throws a red error regarding script execution when activating `.venv`, run:
>
> ```
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
> ```
>
> Then manually activate it with:
>
> ```
> .\.venv\Scripts\Activate.ps1
> ```

### Step 4: Install Dependencies

With **`(.venv)`** activated in your terminal, run:

```
pip install -r requirements.txt
```

It installs both core project packages and the background helper tools required by Flask:

**Primary Project Libraries**

* **`Flask`**: The core Python web framework used to build our server, endpoints, and application routes.

* **`mysql-connector-python`**: The official MySQL driver that allows Python to connect, execute queries, and interact with our MySQL database.

* **`python-dotenv`**: Reads credentials (i.e. MySQL password) from your local `.env` file into `config.py`, which handles logging in to your local MySQL server.

**Required Helper Dependencies (Installed Automatically)**

* **`Werkzeug`**: The underlying engine behind Flask that handles HTTP requests, responses, and URL routing.

* **`Jinja2`**: The templating engine used to render dynamic HTML pages with Python variables.

* **`MarkupSafe`**: Automatically escapes string input in HTML to protect our app from Cross-Site Scripting (XSS) security vulnerabilities.

* **`itsdangerous`**: Provides cryptographic signing to securely sign session cookies and user tokens.

* **`click`**: Powers Flask's internal command-line interface.

* **`blinker`**: Handles internal event signaling across different Flask blueprints and components.

### Step 5: Create Your Local `.env` Configuration File

Because database passwords and local credentials must remain private, create your own `.env` file locally:

1. Create a new file named **`.env`** in the root directory of your project.

2. Add the following template settings:

```
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD= //ur local workbench password
MYSQL_DB=mooc
MYSQL_PORT=3306
SECRET_KEY=basta_kailangan_daw_ito
```

3. Replace `your_local_mysql_password` with your actual MySQL Workbench root password.

### Step 6: Run the Server

1. Execute the application entry point:

```
python app.py
```

2. Open your web browser and navigate to:

   ```
   http://127.0.0.1:5000
   ```

3. To stop the server at any time, press `Ctrl + C` in the terminal.

## Reminders

* **Never push `.env` or `.venv`**: These should be ignored by `.gitignore` to protect your credentials.

* **Installing new packages**: If you install a new Python package using `pip install <package_name>`, remember to update the requirements file by running:

  ```
  pip freeze > requirements.txt
  ```

  Then commit and push `requirements.txt` so your team stays in sync.