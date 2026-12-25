from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from backend.app.analyzer import analyze

app = FastAPI(title="Resume Studio API", version="0.1.0",
              description="Transparent resume-job alignment heuristics; not a hiring prediction.")

class AnalysisRequest(BaseModel):
    resume: str = Field(min_length=1, max_length=100000)
    job_description: str = Field(min_length=1, max_length=100000)

@app.get("/health")
def health():
    return {"status": "ok", "service": "resume-studio"}

@app.post("/api/v1/analyze")
def run_analysis(req: AnalysisRequest):
    try:
        return analyze(req.resume, req.job_description)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
