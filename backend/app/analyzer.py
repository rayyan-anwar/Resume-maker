"""Combined ATS and explainable resume-job analysis engine."""
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILLS = ["python","javascript","typescript","java","c++","sql","machine learning","deep learning","data analysis","pandas","scikit-learn","tensorflow","pytorch","fastapi","react","node.js","docker","kubernetes","aws","azure","nlp","computer vision","generative ai","explainable ai","shap","lime","rag","git","communication","leadership","project management","research","statistics","html","css","postgresql","mongodb","linux","rest api","transformers"]
SECTIONS = ["summary","objective","experience","education","skills","projects","certifications","publications"]

def extract_skills(text: str) -> list[str]:
    text = text.lower()
    return sorted(s for s in SKILLS if re.search(r"(?<![\\w+#])" + re.escape(s) + r"(?![\\w+#])", text))

def _similarity(resume: str, job: str) -> float:
    try:
        matrix = TfidfVectorizer(stop_words="english").fit_transform([resume, job])
        return float(cosine_similarity(matrix[0:1], matrix[1:2])[0, 0])
    except ValueError:
        return 0.0

def analyze(resume: str, job_description: str) -> dict:
    if not isinstance(resume, str) or not isinstance(job_description, str):
        raise TypeError("resume and job_description must be strings")
    resume, job_description = resume.strip(), job_description.strip()
    if not resume or not job_description:
        raise ValueError("resume and job_description must not be empty")
    resume_skills, job_skills = set(extract_skills(resume)), set(extract_skills(job_description))
    matched, missing = sorted(resume_skills & job_skills), sorted(job_skills - resume_skills)
    coverage = len(matched) / len(job_skills) if job_skills else 0.0
    detected = [s for s in SECTIONS if re.search(r"(?im)^\\s*" + re.escape(s) + r"\\s*[:\\-]?", resume)]
    words = len(resume.split())
    similarity = _similarity(resume, job_description)
    warnings = []
    if words < 80:
        warnings.append("Resume text is short; add relevant, evidence-backed detail.")
    if not re.search(r"@|\\+?\\d[\\d\\s().-]{7,}", resume):
        warnings.append("Contact information may be incomplete.")
    # Corrects the former ATS formula that counted skill coverage twice.
    components = {"skill_coverage": round(coverage * 65, 2),
                  "section_structure": round(min(len(detected) / 6, 1) * 20, 2),
                  "resume_detail": round(min(words / 350, 1) * 15, 2)}
    return {"score": round(sum(components.values()), 2),
            "score_label": "heuristic resume readiness indicator",
            "matched_skills": matched, "missing_skills": missing,
            "resume_skills_detected": sorted(resume_skills),
            "job_skills_detected": sorted(job_skills),
            "sections_detected": detected, "word_count": words,
            "text_similarity_tfidf": round(similarity, 4),
            "contributions": components, "warnings": warnings,
            "recommendations": ["Add missing role-relevant skills only when substantiated.",
              "Use standard headings and quantify genuine outcomes.",
              "Tailor examples without copying unsupported claims."],
            "limitations": ["Exact phrase matching over a limited vocabulary misses synonyms and context.",
              "TF-IDF similarity is lexical, not semantic understanding.",
              "This score is not validated for hiring, ranking, or job performance."]}
