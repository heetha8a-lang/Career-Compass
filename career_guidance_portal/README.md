# Career Guidance and Information Portal (Python + Flask + Aiven PostgreSQL + Scikit-learn)

A modular college engineering project built with:
- **Frontend:** HTML5, CSS3, JavaScript, Bootstrap 5
- **Backend:** Python, Flask, Werkzeug password hashing, session management
- **Database:** Aiven PostgreSQL (existing 9 tables preserved — never dropped or recreated)
- **Machine Learning:** Scikit-learn (`TfidfVectorizer` + `cosine_similarity`)

> **Important ML Note:** TF-IDF is a **text representation technique** that converts text into weighted numeric vectors. Cosine Similarity measures the **angular similarity** between those vectors. Together, they implement a **content-based recommendation system** — *not* a classification algorithm.

## Folder Structure

```
career_guidance_portal/
├── app.py                  # Flask application and routes
├── config.py               # Environment-driven configuration
├── db.py                   # Aiven PostgreSQL connection helper (parameterized SQL)
├── requirements.txt        # Python package list
├── .env.example            # Copy to .env and fill your secrets
├── .gitignore
├── ml/
│   └── recommendation.py   # Scikit-learn TF-IDF + Cosine Similarity engine
├── templates/
│   ├── base.html           # Shared Bootstrap 5 layout
│   ├── index.html          # Home page (Stage 1 complete)
│   ├── login.html          # Student login (Stage 2)
│   └── register.html       # Student registration (Stage 2)
└── static/
    ├── css/
    │   └── style.css       # Custom navy & indigo theme
    └── js/
        └── script.js       # Form validation & helpers
```

## Run on Your MacBook

```bash
cd career_guidance_portal
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env with your Aiven DATABASE_URL and a strong random SECRET_KEY
# IMPORTANT: Rotate your Aiven password if it was ever shared in chat!

python app.py
# Open http://127.0.0.1:5000
```

## Honest Implementation Status (Staged Rollout)

| Stage | Module | Status |
|---|---|---|
| Stage 1 | Architecture, Flask app shell, Bootstrap 5 Home page, CSS/JS | Complete |
| Stage 2 | PostgreSQL connector, Registration, Login, Password hashing, Sessions | Complete starter |
| Stage 3 | Scikit-learn TF-IDF + Cosine Similarity recommender (+ Colab test block) | Complete |
| Stage 4 | Full Profile, Assessment, Courses, Colleges Comparison, Scholarships, Jobs, Admin CRUD | Next stage (extend routes using `db.py`) |
