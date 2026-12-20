"""
Aiven PostgreSQL database helper.

Uses strictly parameterized queries (%s placeholders) to prevent SQL injection.
Does NOT create, alter, drop, or recreate your existing 9 tables:
  1. students
  2. student_profiles
  3. careers
  4. courses
  5. colleges
  6. scholarships
  7. opportunities
  8. career_recommendations
  9. admins
"""

import os
import psycopg2
from psycopg2.extras import RealDictCursor


def get_connection():
    """Return a new SSL-enabled PostgreSQL connection using DATABASE_URL."""
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is missing. Copy .env.example to .env and configure it."
        )
    return psycopg2.connect(database_url, sslmode="require", cursor_factory=RealDictCursor)


def fetch_all(query, params=None):
    """Run a parameterized SELECT query and return a list of dictionary rows."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params or ())
            return cur.fetchall()
    finally:
        conn.close()


def fetch_one(query, params=None):
    """Run a parameterized SELECT query and return a single row or None."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params or ())
            return cur.fetchone()
    finally:
        conn.close()


def execute_write(query, params=None):
    """Run a parameterized INSERT/UPDATE/DELETE query and commit."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(query, params or ())
            row = cur.fetchone() if cur.description else None
        conn.commit()
        return row
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
