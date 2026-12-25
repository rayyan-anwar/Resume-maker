import pytest
from backend.app.analyzer import analyze, extract_skills

def test_skill_extraction_boundaries():
    assert "python" in extract_skills("Python developer")
    assert "python" not in extract_skills("pythonic")

def test_score_components_are_distinct_and_sum():
    resume = ("SUMMARY\\nPython developer. EXPERIENCE\\nBuilt APIs. EDUCATION\\nBSc. SKILLS\\nPython SQL " + "work " * 90 + "a@b.com")
    result = analyze(resume, "Python SQL FastAPI engineer")
    assert result["matched_skills"] == ["python", "sql"]
    assert result["missing_skills"] == ["fastapi"]
    assert set(result["contributions"]) == {"skill_coverage", "section_structure", "resume_detail"}
    assert result["score"] == round(sum(result["contributions"].values()), 2)

def test_empty_input_rejected():
    with pytest.raises(ValueError):
        analyze("", "Python")

def test_similarity_is_bounded():
    result = analyze("Python developer " + "experience " * 100, "Python developer")
    assert 0 <= result["text_similarity_tfidf"] <= 1
