class AiServiceError(Exception):
    """Base class for expected errors returned by the AI provider."""


class InvalidApiKeyError(AiServiceError):
    """The provider credentials are missing or were rejected."""


class RateLimitError(AiServiceError):
    """The provider rejected the request because its quota was exhausted."""

class LLMTimeoutError(AiServiceError):
    """LLM Timeout Error"""

