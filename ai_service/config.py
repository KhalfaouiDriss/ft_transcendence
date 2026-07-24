"""Application configuration."""

import os
from functools import lru_cache

from dotenv import load_dotenv
from pydantic import BaseModel

# Load variables from a local .env file into the process environment.
# This is a no-op in production environments where env vars are injected
# directly (e.g. Docker, cloud platforms).
load_dotenv()


class Settings(BaseModel):
    groq_api_key: str
    groq_model: str
    groq_base_url: str = "https://api.groq.com/openai/v1"


class ConfigError(Exception):
    """Raised when application configuration is invalid or incomplete."""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "").strip()
    if not api_key or api_key == "your_groq_api_key_here" or not model:
        raise ConfigError("Set GROQ_API_KEY and GROQ_MODEL")
    return Settings(groq_api_key=api_key, groq_model=model)
