"""Application configuration loaded securely from environment variables."""

import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY") or os.urandom(32).hex()
    DATABASE_URL = os.environ.get("DATABASE_URL", "")
    DEBUG = os.environ.get("FLASK_DEBUG", "False").lower() == "true"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
