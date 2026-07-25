import json
import re
import httpx
from config import Settings

class LLMError(Exception):
    """Raised when there's an error calling the LLM or parsing its response."""
    pass

def _parse_json_content(content: str) -> dict:
    text = content.strip()
    # Handle optional markdown code fences
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", text, flags=re.DOTALL | re.IGNORECASE)
    if fenced:
        text = fenced.group(1)

    start = text.find("{")
    if start == -1:
        raise json.JSONDecodeError("No JSON object found", text, 0)
    
    data, _ = json.JSONDecoder().raw_decode(text[start:])
    if not isinstance(data, dict):
        raise TypeError("Provider response must be a JSON object")
    return data

async def generate_json(prompt: str, settings: Settings) -> dict:
    payload = {
        "model": settings.groq_model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.1,
    }
    headers = {"Authorization": f"Bearer {settings.groq_api_key}"}
    
    try:
        async with httpx.AsyncClient(base_url=settings.groq_base_url, timeout=30) as client:
            response = await client.post("/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        return _parse_json_content(content)
    except Exception as exc:
        raise LLMError(f"LLM call failed: {exc}") from exc
