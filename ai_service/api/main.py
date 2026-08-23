from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from models.request import QuizRequest
from models.response import QuizResponse
from services.errors import InvalidApiKeyError, RateLimitError
from services.quiz_generator import generate_quiz

app = FastAPI(title="Quiz service")

WEB_DIR = Path(__file__).resolve().parent.parent / "web"


@app.get("/", include_in_schema=False)
async def index() -> FileResponse:
    return FileResponse(WEB_DIR / "index.html")


@app.get("/health", include_in_schema=False)
async def health() -> dict[str, str]:
    return {"status": "ok"}

@app.post("/quiz/generate", response_model=QuizResponse)
async def create_quiz(request: QuizRequest) -> QuizResponse:
    try:
        return await generate_quiz(request)
    except RateLimitError as exc:
        raise HTTPException(429, detail="AI rate limit reached. Please try again later.")
    except InvalidApiKeyError as exc:
        raise HTTPException(503, detail="AI service API key is missing or invalid.")
    except Exception as exc:
        raise HTTPException(502, detail=f"Failed to generate quiz: {exc}")
