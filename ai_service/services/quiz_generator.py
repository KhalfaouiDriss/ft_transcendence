import logging

import httpx

from models.request import QuizRequest
from models.response import QuizResponse
from prompts.quiz_prompt import build_quiz_prompt, build_quiz_system_prompt
from services.llm_client import generate_json
from services.errors import AiServiceError

logger = logging.getLogger(__name__)


async def generate_quiz(request: QuizRequest) -> QuizResponse:
    system_prompt = build_quiz_system_prompt()
    prompt = build_quiz_prompt(
        request.category, request.subcategory, request.number_of_questions, request.history
    )
    for provider in ("groq", "openrouter"):
        try:
            data = await generate_json(prompt, system_prompt, provider=provider)
            quiz = QuizResponse.model_validate(data)
            if len(quiz.questions) != request.number_of_questions:
                raise ValueError("Generated question count does not match the requested count")
            return quiz
        except (
            AiServiceError, httpx.HTTPError, ValueError, RuntimeError,
            KeyError, IndexError, TypeError, AttributeError,
        ) as exc:
            if provider == "openrouter":
                raise
            logger.warning("Groq failed (%s); trying OpenRouter", type(exc).__name__)
