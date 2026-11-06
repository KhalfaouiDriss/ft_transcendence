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

async def generate_json(prompt: str, system_prompt: str, provider: str = "groq") -> dict:
    settings = get_settings()

    if provider == "groq":
        api_key = settings.groq_api_key
        model = settings.groq_model
        base_url = settings.groq_base_url
    elif provider == "openrouter":
        api_key = settings.openrouter_api_key
        model = settings.openrouter_model
        base_url = settings.openrouter_base_url
    else:
        raise ValueError(f"Unknown AI provider: {provider}")

    if not api_key:
        raise InvalidApiKeyError(f"{provider.upper()}_API_KEY is missing")

    payload = {
        "model": model,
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
        "Authorization": f"Bearer {api_key}"
    }

    client = httpx.AsyncClient(
        base_url=base_url,
        timeout=20,
    )

    try:
        response = await client.post(
            "/chat/completions",
            json=payload,
            headers=headers,
        )

    except httpx.TimeoutException:
        raise LLMTimeoutError(f"{provider} took too long to respond")

    finally:
        await client.aclose()

    if response.status_code == 429:
        raise RateLimitError(f"{provider} rate limit reached")

    if response.status_code in (401, 403):
        raise InvalidApiKeyError(f"Invalid {provider.upper()}_API_KEY")

    response.raise_for_status()

    data = response.json()

    choices = data.get("choices")

    if not choices:
        raise RuntimeError(
            f"{provider} returned no choices"
        )

    message = choices[0].get("message")

    if not message:
        raise RuntimeError(
            f"{provider} response missing message"
        )

    content = message.get("content")

    if not content:
        raise RuntimeError(
            f"{provider} response missing content"
        )
    return json.loads(content)
