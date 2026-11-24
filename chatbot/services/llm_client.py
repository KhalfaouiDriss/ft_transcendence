from groq import Groq, AuthenticationError, RateLimitError, APITimeoutError, APIConnectionError, InternalServerError, BadRequestError
from config import get_settings
from services.errors import LLMConfigurationError, LLMAuthenticationError, LLMResponseError, LLMRateLimitError, LLMTimeoutError, LLMConnectionError, LLMProviderError
from services.tools.definitions import tools


def create_client() -> Groq:
    settings = get_settings()

    if not settings.groq_api_key:
        raise LLMConfigurationError("GROQ_API_KEY is missing")
    
    client = Groq(
        api_key=settings.groq_api_key,
        timeout=settings.llm_timeout_seconds
    )

    return client


def request_completion(client: Groq, messages: list, allow_tools: bool = True):
    settings = get_settings()

    try:
        request_options = {
            "model": settings.llm_model,
            "messages": messages,
            "temperature": settings.llm_temperature,
        }
        if allow_tools:
            request_options["tools"] = tools

        try:
            completion = client.chat.completions.create(**request_options)
        except BadRequestError as e:
            # Groq can reject a generated tool call before returning a completion
            # when its arguments do not match the declared schema. Retry once with
            # a direct reminder about the tool argument contract.
            if not allow_tools or not _is_tool_validation_error(e):
                raise

            retry_messages = list(messages)
            retry_messages.insert(1, {
                "role": "system",
                "content": (
                    "Tool argument reminder: search_local_docs and search_wikipedia "
                    "each accept exactly one string argument named query. For local "
                    "documentation, give a natural-language search query; never pass "
                    "file paths, line numbers, or other fields."
                ),
            })
            request_options["messages"] = retry_messages
            completion = client.chat.completions.create(**request_options)

    except AuthenticationError as e:
        raise LLMAuthenticationError("Invalid Groq API key") from e

    except RateLimitError as e:
        raise LLMRateLimitError("Groq rate limit reached") from e

    except APITimeoutError as e:
        raise LLMTimeoutError("Groq request timed out") from e

    except APIConnectionError as e:
        raise LLMConnectionError("Could not connect to Groq") from e

    except InternalServerError as e:
        raise LLMProviderError("Groq server error") from e

    except BadRequestError as e:
        raise LLMResponseError("Groq rejected invalid tool arguments") from e

    if not completion or not completion.choices:
        raise LLMResponseError("No completion returned from the LLM provider")

    message = completion.choices[0].message

    if not message.content and not message.tool_calls:
        raise LLMResponseError("LLM returned neither content nor tool calls")

    return message


def _is_tool_validation_error(error: BadRequestError) -> bool:
    """Return whether Groq rejected a generated tool call for its schema."""
    body = getattr(error, "body", None)
    if isinstance(body, dict):
        details = body.get("error", body)
        if isinstance(details, dict) and details.get("code") == "tool_use_failed":
            return True

    return "tool_use_failed" in str(error)
