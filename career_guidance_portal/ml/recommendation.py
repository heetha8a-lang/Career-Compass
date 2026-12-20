"""
Content-Based Career Recommendation Engine
Techniques:
  1. TF-IDF Vectorization (text representation into weighted numeric vectors)
  2. Cosine Similarity (angular similarity measure between vectors)

IMPORTANT: TF-IDF and Cosine Similarity are NOT classification algorithms.
They measure how closely a student's skills, interests, and qualifications
align with each career's description, required skills, and keywords.
"""

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def build_career_corpus(careers):
    """Combine relevant career text fields into a single document per career."""
    corpus = []
    for career in careers:
        text = " ".join([
            str(career.get("title", "")),
            str(career.get("title", "")),
            str(career.get("category", "")),
            str(career.get("description", "") or career.get("overview", "")),
            str(career.get("required_skills", "")),
            str(career.get("required_skills", "")),
            str(career.get("qualifications", "")),
            str(career.get("keywords", "")),
        ])
        corpus.append(text.strip())
    return corpus


def recommend_careers(student_text, careers, top_n=5):
    """
    Rank careers against the student's combined profile text using
    TF-IDF vectorization and Cosine Similarity.
    """
    if not student_text or not careers:
        return []

    corpus = build_career_corpus(careers)

    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        smooth_idf=True,
        norm="l2",
    )

    career_matrix = vectorizer.fit_transform(corpus)
    student_vector = vectorizer.transform([student_text])
    scores = cosine_similarity(student_vector, career_matrix).flatten()

    feature_names = vectorizer.get_feature_names_out()
    student_weights = student_vector.toarray().flatten()

    ranked_indices = scores.argsort()[::-1][:top_n]
    recommendations = []

    for idx in ranked_indices:
        career = careers[idx]
        score = float(scores[idx])
        doc_weights = career_matrix[idx].toarray().flatten()
        contributions = student_weights * doc_weights
        top_term_idx = contributions.argsort()[::-1][:5]
        matched_terms = [
            feature_names[t] for t in top_term_idx if contributions[t] > 0
        ]

        reasons = []
        if matched_terms:
            reasons.append(f"Top TF-IDF overlapping terms: {', '.join(matched_terms)}.")
        else:
            reasons.append("Limited vocabulary overlap; add more skills or subjects.")

        recommendations.append({
            "career": career,
            "similarity_score": round(score, 4),
            "match_percentage": round(score * 100, 1),
            "matched_terms": matched_terms,
            "reasons": reasons,
        })

    return recommendations


# Quick standalone test (also runnable directly in Google Colab!)
if __name__ == "__main__":
    sample_careers = [
        {
            "title": "Data Scientist",
            "category": "Data & AI",
            "description": "Analyze data, statistics, predictive modeling, visualization.",
            "required_skills": "Python SQL Statistics Machine Learning Pandas Scikit-learn",
            "qualifications": "B.Tech CS, Data Science, or B.Sc Statistics",
            "keywords": "analytics forecasting machine learning",
        },
        {
            "title": "Full-Stack Software Engineer",
            "category": "Software Engineering",
            "description": "Build web applications with HTML CSS JavaScript Flask PostgreSQL.",
            "required_skills": "Python Flask JavaScript HTML CSS SQL PostgreSQL Bootstrap",
            "qualifications": "B.Tech CSE/IT or BCA/MCA",
            "keywords": "web development backend frontend apis",
        },
        {
            "title": "UI/UX Designer",
            "category": "Design & Product",
            "description": "User research, wireframing, typography, accessible prototypes.",
            "required_skills": "Figma Wireframing Prototyping Accessibility HTML CSS",
            "qualifications": "B.Des or design portfolio",
            "keywords": "creativity visual design usability",
        },
    ]

    student = "Python SQL machine learning statistics pandas data visualization B.Tech CSE"
    for item in recommend_careers(student, sample_careers, top_n=3):
        print(
            f"{item['career']['title']:30s} | "
            f"cosine={item['similarity_score']:.4f} ({item['match_percentage']}%) | "
            f"terms={item['matched_terms']}"
        )
