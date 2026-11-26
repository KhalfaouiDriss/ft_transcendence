from models.request import QuizRequest
from models.response import QuizResponse
from prompts.quiz_prompt import build_quiz_prompt, build_quiz_system_prompt
from services.llm_client import generate_json


async def generate_quiz(request: QuizRequest) -> QuizResponse:
    system_prompt = build_quiz_system_prompt()
    prompt = build_quiz_prompt(request.category, request.subcategory, request.number_of_questions, request.history)
    for p in ("groq", "openrouter"):
        try:
            data = await generate_json(prompt, system_prompt, p)
            quiz = QuizResponse.model_validate(data)
            if len(quiz.questions) != request.number_of_questions:
                raise ValueError(f"{p} returned an incorrect number of questions")
            return quiz
        except Exception:
            if p == "openrouter":
                raise
