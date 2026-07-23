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
    openrouter_api_key: str
    openrouter_model: str
    openrouter_base_url: str = "https://openrouter.ai/api/v1"


class ConfigError(Exception):
    """Raised when application configuration is invalid or incomplete."""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    model = os.getenv("OPENROUTER_MODEL", "").strip()
    if not api_key or api_key == "your_openrouter_api_key_here" or not model:
        raise ConfigError("Set OPENROUTER_API_KEY and OPENROUTER_MODEL")
    return Settings(openrouter_api_key=api_key, openrouter_model=model)
