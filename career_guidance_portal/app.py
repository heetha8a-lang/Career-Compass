"""
Career Guidance and Information Portal — Flask Application
Run locally:
    python app.py
"""

from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, session, flash
from werkzeug.security import generate_password_hash, check_password_hash

from config import Config
from db import fetch_all, fetch_one, execute_write
from ml.recommendation import recommend_careers

app = Flask(__name__)
app.config.from_object(Config)


def login_required(view):
    """Protect student routes so only signed-in users can access them."""
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "student_id" not in session:
            flash("Please log in to continue.", "warning")
            return redirect(url_for("login"))
        return view(*args, **kwargs)
    return wrapped


def admin_required(view):
    """Protect admin routes with role-based session authorization."""
    @wraps(view)
    def wrapped(*args, **kwargs):
        if session.get("role") != "admin":
            flash("Administrator access is required.", "danger")
            return redirect(url_for("login"))
        return view(*args, **kwargs)
    return wrapped


@app.route("/")
def index():
    """Home page — loads featured records when PostgreSQL is configured."""
    careers, courses, scholarships = [], [], []
    db_connected = False
    try:
        careers = fetch_all("SELECT * FROM careers LIMIT 6")
        courses = fetch_all("SELECT * FROM courses LIMIT 4")
        scholarships = fetch_all("SELECT * FROM scholarships LIMIT 3")
        db_connected = True
    except Exception:
        # Keeps the Stage 1 landing page viewable before .env is configured
        db_connected = False

    return render_template(
        "index.html",
        careers=careers,
        courses=courses,
        scholarships=scholarships,
        db_connected=db_connected,
    )


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        full_name = request.form.get("full_name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if len(full_name) < 2 or "@" not in email or len(password) < 8:
            flash("Enter a valid name, email, and password (minimum 8 characters).", "danger")
            return render_template("register.html")

        password_hash = generate_password_hash(password)
        try:
            existing = fetch_one("SELECT id FROM students WHERE email = %s", (email,))
            if existing:
                flash("An account with this email already exists.", "warning")
                return redirect(url_for("login"))

            execute_write(
                """
                INSERT INTO students (full_name, email, password_hash)
                VALUES (%s, %s, %s)
                RETURNING id
                """,
                (full_name, email, password_hash),
            )
            flash("Registration successful. Please log in.", "success")
            return redirect(url_for("login"))
        except Exception as exc:
            flash(f"Database error while registering: check column names ({exc}).", "danger")
    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        try:
            student = fetch_one("SELECT * FROM students WHERE email = %s", (email,))
            if student and check_password_hash(student["password_hash"], password):
                session.clear()
                session["student_id"] = student["id"]
                session["student_name"] = student.get("full_name", email)
                session["role"] = "student"
                flash("Welcome back!", "success")
                return redirect(url_for("index"))
            flash("Invalid email or password.", "danger")
        except Exception as exc:
            flash(f"Could not connect to database: {exc}", "danger")
    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    flash("You have been logged out.", "info")
    return redirect(url_for("index"))


@app.route("/api/recommend-preview", methods=["POST"])
@login_required
def recommend_preview():
    """Example protected endpoint wiring PostgreSQL careers to TF-IDF recommendations."""
    student_text = " ".join([
        request.form.get("skills", ""),
        request.form.get("interests", ""),
        request.form.get("qualification", ""),
    ]).strip()
    careers = fetch_all("SELECT * FROM careers")
    results = recommend_careers(student_text, careers, top_n=5)
    return {"recommendations": [
        {
            "title": r["career"].get("title"),
            "similarity_score": r["similarity_score"],
            "matched_terms": r["matched_terms"],
        }
        for r in results
    ]}


if __name__ == "__main__":
    app.run(debug=app.config["DEBUG"], port=5000)
