import json
import random

import httpx

from config import get_settings


def random_temperature(minimum: float = 0.1, maximum: float = 1.0) -> float:
    """Return a new temperature value for each LLM request."""
    return round(random.uniform(minimum, maximum), 2)


def parse_json(content: str) -> dict:
    start = content.find("{")
    if start == -1:
        raise ValueError("No JSON object found.")
    return json.loads(content[start:])


async def generate_json(prompt: str) -> dict:
    settings = get_settings()

    payload = {
        "model": settings.groq_model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": random_temperature(),
    }

    headers = {"Authorization": f"Bearer {settings.groq_api_key}"}

    async with httpx.AsyncClient(
        base_url=settings.groq_base_url, timeout=30
    ) as client:
        response = await client.post(
            "/chat/completions", json=payload, headers=headers
        )

    response.raise_for_status()
    content = response.json()["choices"][0]["message"]["content"]
    return parse_json(content)
