from fastapi import FastAPI, HTTPException
from models.request import QuizRequest
from models.response import QuizResponse
from services.quiz_generator import generate_quiz

app = FastAPI(title="Quiz service")

@app.post("/quiz/generate", response_model=QuizResponse)
async def create_quiz(request: QuizRequest) -> QuizResponse:
    try:
        return await generate_quiz(request)
    except Exception as exc:
        raise HTTPException(502, detail=f"Failed to generate quiz: {exc}")
