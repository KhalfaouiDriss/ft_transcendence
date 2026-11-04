class LLMError(Exception):
    """Base exception for LLM-related errors."""

class LLMConfigurationError(LLMError):
    """Missing or invalid LLM configuration."""

class LLMAuthenticationError(LLMError):
    """Invalid provider credentials."""

class LLMRateLimitError(LLMError):
    """Provider rate limit exceeded."""

class LLMTimeoutError(LLMError):
    """LLM request timed out."""

class LLMConnectionError(LLMError):
    """Could not connect to the LLM provider."""

class LLMProviderError(LLMError):
    """Unexpected error returned by the LLM provider."""

class LLMResponseError(LLMError):
    """Invalid or unexpected LLM response."""
