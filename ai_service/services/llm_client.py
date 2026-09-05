import json
import random

import httpx

from config import get_settings
from services.errors import (
    InvalidApiKeyError,
    RateLimitError,
    LLMTimeoutError,
)

def random_temperature() -> float:
    return round(random.uniform(0.1, 1.0), 2)

async def generate_json(prompt: str, system_prompt: str) -> dict:
    settings = get_settings()

    if not settings.groq_api_key:
        raise InvalidApiKeyError("GROQ_API_KEY is missing")

    payload = {
        "model": settings.groq_model,
        "messages": [
            {
                "role": "system",
                "content": system_prompt,
            },
            {
                "role": "user",
                "content": prompt,
            }
        ],
        "temperature": random_temperature(),
    }

    headers = {
        "Authorization": f"Bearer {settings.groq_api_key}"
    }

    client = httpx.AsyncClient(
        base_url=settings.groq_base_url,
        timeout=20,
    )

    try:
        response = await client.post(
            "/chat/completions",
            json=payload,
            headers=headers,
        )

    except httpx.TimeoutException:
        raise LLMTimeoutError("Groq took too long to respond")

    finally:
        await client.aclose()

    if response.status_code == 429:
        raise RateLimitError("Groq rate limit reached")

    if response.status_code in (401, 403):
        raise InvalidApiKeyError("Invalid GROQ_API_KEY")

    data = response.json()

    choices = data.get("choices")

    if not choices:
        raise RuntimeError(
            f"Groq returned no choices: {data}"
        )

    message = choices[0].get("message")

    if not message:
        raise RuntimeError(
            f"Groq response missing message: {data}"
        )

    content = message.get("content")

    if not content:
        raise RuntimeError(
            f"Groq response missing content: {data}"
        )
    content = data["choices"][0]["message"]["content"]

    return json.loads(content)
