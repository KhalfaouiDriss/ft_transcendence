class ChatbotError(Exception):
    """Base exception with an HTTP status and safe message for the API."""

    http_status = 500
    code = "CHATBOT_ERROR"
    user_message = "The chatbot could not process your request."


class LLMError(ChatbotError):
    """Base exception for LLM-related errors."""

    http_status = 502
    code = "LLM_ERROR"
    user_message = "The chatbot could not get a response from its language model."


class LLMConfigurationError(LLMError):
    """Missing or invalid LLM configuration."""

    http_status = 503
    code = "LLM_NOT_CONFIGURED"
    user_message = "The chatbot is temporarily unavailable."


class LLMAuthenticationError(LLMError):
    """Invalid provider credentials."""

    code = "LLM_AUTHENTICATION_ERROR"
    user_message = "The chatbot is temporarily unavailable."


class LLMRateLimitError(LLMError):
    """Provider rate limit exceeded."""

    http_status = 429
    code = "LLM_RATE_LIMITED"
    user_message = "The chatbot is busy. Please try again shortly."


class LLMTimeoutError(LLMError):
    """LLM request timed out."""

    http_status = 504
    code = "LLM_TIMEOUT"
    user_message = "The chatbot took too long to respond. Please try again."


class LLMConnectionError(LLMError):
    """Could not connect to the LLM provider."""

    code = "LLM_CONNECTION_ERROR"
    user_message = "The chatbot is temporarily unavailable. Please try again."


class LLMProviderError(LLMError):
    """Unexpected error returned by the LLM provider."""

    code = "LLM_PROVIDER_ERROR"


class LLMResponseError(LLMError):
    """Invalid or unexpected LLM response."""

    code = "LLM_RESPONSE_ERROR"
