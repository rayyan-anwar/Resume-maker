# Resume Studio

Browser-first resume and professional document workspace consolidating the capabilities of the two standalone resume-analysis repositories.

## Features
- Live resume builder with Classic, Modern and Compact layouts.
- Browser print-to-PDF export (choose Save as PDF).
- Editable cover letter, formal application, notice, resignation and experience-letter drafts.
- ATS-style skill coverage, missing-keyword review and explainable score components.
- FastAPI endpoint: POST /api/v1/analyze.
- Local-first frontend; resume text is not uploaded by the static website.

## Run the frontend
Open index.html, or run python -m http.server 8000 and visit http://localhost:8000.

## Run the API
python -m pip install -r requirements.txt
uvicorn backend.app.main:app --reload

Health: GET /health. Analysis JSON: {"resume":"...","job_description":"..."}.

## Method and responsible use
The former ATS analyzer formula double-counted the same skill-coverage term. This implementation uses distinct components: skill coverage (65%), section structure (20%) and resume detail (15%). TF-IDF cosine similarity is exposed separately as a lexical diagnostic, not described as semantic understanding. Skill matching uses a limited explicit vocabulary and exact phrase matching.

Scores are heuristic writing feedback only. They are not validated hiring predictors, candidate rankings, or job-performance measures. Do not use them for automated hiring or rejection. Verify every suggestion and never add skills or experience you do not have.

## Source projects consolidated
- https://github.com/rayyan-anwar/ats-resume-analyzer
- https://github.com/rayyan-anwar/explainable-ai-resume-analyzer

Their original repositories and histories remain unchanged.
