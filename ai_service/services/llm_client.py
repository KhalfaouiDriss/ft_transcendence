import asyncio
import json
import random

import httpx

from config import get_settings
from services.errors import InvalidApiKeyError, RateLimitError


def random_temperature() -> float:
    return round(random.uniform(0.1, 1.0), 2)


def parse_json(content: str) -> dict:
    start = content.find("{")

    if start == -1:
        raise ValueError("No JSON found in LLM response")

    return json.loads(content[start:])


async def generate_json(prompt: str) -> dict:
    settings = get_settings()

    if not settings.groq_api_key:
        raise InvalidApiKeyError("GROQ_API_KEY is missing")

    payload = {
        "model": settings.groq_model,
        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ],
        "temperature": random_temperature(),
    }

    headers = {
        "Authorization": f"Bearer {settings.groq_api_key}"
    }

    async with httpx.AsyncClient(
        base_url=settings.groq_base_url,
        timeout=30
    ) as client:

        for attempt in range(3):

            response = await client.post(
                "/chat/completions",
                json=payload,
                headers=headers
            )

            if response.status_code != 429:
                break

            if attempt < 2:
                await asyncio.sleep(2 ** attempt)

    if response.status_code == 429:
        raise RateLimitError("Groq rate limit reached")

    if response.status_code in (401, 403):
        raise InvalidApiKeyError("Invalid GROQ_API_KEY")

    response.raise_for_status()

    data = response.json()

    content = data["choices"][0]["message"]["content"]

    return parse_json(content)