"""
Centralized application configuration.

This module is the SINGLE source of truth for environment-based settings.
No other module should call `os.getenv` directly everything reads
configuration through the `Settings` object exposed here.
"""

from __future__ import annotations

import os
from functools import lru_cache

from dotenv import load_dotenv
from pydantic import BaseModel, Field, field_validator

# Load variables from a local .env file into the process environment.
# This is a no-op in production environments where env vars are injected
# directly (e.g. Docker, cloud platforms).
load_dotenv()


class Settings(BaseModel):
    """
    Strongly-typed, validated application settings.

    Using Pydantic here means malformed or missing configuration fails
    fast, at startup, with a clear error message — instead of failing
    later inside an LLM call with a confusing stack trace.
    """

    openrouter_api_key: str = Field(
        ...,
        description="Secret API key used to authenticate with OpenRouter.",
    )
    openrouter_model: str = Field(
        ...,
        description="OpenRouter model slug, e.g. 'qwen/qwen-2.5-72b-instruct:free'.",
    )
    openrouter_base_url: str = Field(
        default="https://openrouter.ai/api/v1",
        description="Base URL for the OpenRouter OpenAI-compatible API.",
    )

    @field_validator("openrouter_api_key")
    @classmethod
    def api_key_must_not_be_placeholder(cls, value: str) -> str:
        """Fail fast if the user forgot to set a real API key."""
        if not value or value.strip() == "" or "your_openrouter_api_key_here" in value:
            raise ValueError(
                "OPENROUTER_API_KEY is missing or still set to the placeholder "
                "value. Set a real key in your .env file."
            )
        return value

    @field_validator("openrouter_model")
    @classmethod
    def model_must_not_be_empty(cls, value: str) -> str:
        if not value or value.strip() == "":
            raise ValueError("OPENROUTER_MODEL must not be empty.")
        return value


class ConfigError(Exception):
    """Raised when application configuration is invalid or incomplete."""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Build and cache the application Settings object.

    Cached with `lru_cache` so environment variables are only read and
    validated once per process, and every module gets the same instance.

    Raises:
        ConfigError: if required environment variables are missing or invalid.
    """
    try:
        return Settings(
            openrouter_api_key=os.getenv("OPENROUTER_API_KEY", ""),
            openrouter_model=os.getenv("OPENROUTER_MODEL", ""),
            openrouter_base_url=os.getenv(
                "OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"
            ),
        )
    except Exception as exc:  # Pydantic ValidationError or similar
        raise ConfigError(f"Invalid application configuration: {exc}") from exc