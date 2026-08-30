from models.request import QuizRequest
from models.response import QuizResponse
from prompts.quiz_prompt import build_quiz_prompt, build_quiz_system_prompt
from services.llm_client import generate_json


async def generate_quiz(request: QuizRequest) -> QuizResponse:
    system_prompt = build_quiz_system_prompt()
    prompt = build_quiz_prompt(request.category, request.subcategory, request.number_of_questions)
    data = await generate_json(prompt, system_prompt)
    return QuizResponse.model_validate(data)
