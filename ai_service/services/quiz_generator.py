from config import get_settings
from models.request import QuizRequest
from models.response import QuizResponse
from prompts.quiz_prompt import build_quiz_prompt
from services.llm_client import generate_json

async def generate_quiz(request: QuizRequest) -> QuizResponse:
    prompt = build_quiz_prompt(request.category, request.subcategory, request.number_of_questions)
    settings = get_settings()
    data = await generate_json(prompt, settings)
    return QuizResponse.model_validate(data)
