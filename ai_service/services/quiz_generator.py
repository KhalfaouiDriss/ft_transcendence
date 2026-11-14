from models.request import QuizRequest
from models.response import QuizResponse
from prompts.quiz_prompt import build_quiz_prompt, build_quiz_system_prompt
from services.llm_client import generate_json


async def generate_quiz(request: QuizRequest) -> QuizResponse | None:
    system_prompt = build_quiz_system_prompt()
    prompt = build_quiz_prompt(request.category, request.subcategory, request.number_of_questions, request.history)
    for provider in ("groq", "openrouter"):
        try:
            data = await generate_json(prompt, system_prompt, provider=provider)
            quiz = QuizResponse.model_validate(data)
            if len(quiz.questions) == request.number_of_questions:
                return quiz
        except Exception:
            continue
