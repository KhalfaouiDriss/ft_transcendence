from services.llm_client import create_client, request_completion
from services.tools.local_docs import search_local_docs
from services.tools.wikipedia import search_wikipedia
from groq.types.chat import ChatCompletionMessageToolCall
import json
from config import get_settings
from prompts.chat_prompt import system_prompt
from services.errors import LLMError


def chat(user_message: str) -> dict:
    settings = get_settings()

    messages = [
        {
            "role": "system",
            "content": system_prompt
        },
        {
            "role": "user",
            "content": user_message
        }
    ]

    client = create_client()
    tools_used = []
    sources = []

    # A tool round needs a following model call to turn the tool results into
    # a user-facing answer, so allow one extra completion for that final reply.
    for tool_round in range(settings.max_tool_rounds + 1):
        response = request_completion(client, messages)

        if not response.tool_calls:
            return {
                "answer": response.content,
                "sources": sources,
                "tools": tools_used,
            }

        if tool_round == settings.max_tool_rounds:
            messages.append({
                "role": "user",
                "content": (
                    "You have reached the search limit. Answer the original question now "
                    "using only the information already retrieved. Do not ask for more tools. "
                    "If the retrieved information is insufficient, say so clearly."
                ),
            })
            final_response = request_completion(client, messages, allow_tools=False)
            return {
                "answer": final_response.content,
                "sources": sources,
                "tools": tools_used,
            }

        messages.append(response.model_dump(exclude_none=True))

        for tool_call in response.tool_calls:
            tool_name = tool_call.function.name
            tools_used.append(tool_name)
            tool_result = execute_tool(tool_call)
            sources.extend(get_sources(tool_name, tool_result))

            messages.append({
                "role": "tool",
                "name": tool_call.function.name,
                "tool_call_id": tool_call.id,
                "content": json.dumps(tool_result)
            })

    raise LLMError("Maximum tool rounds reached without a final response.")


def get_sources(tool_name: str, tool_result: dict) -> list[dict]:
    """Convert tool results into source details for the chat response."""
    sources = []

    for result in tool_result.get("results", []):
        if tool_name == "search_local_docs" and result.get("source"):
            source = {
                "type": "docs",
                "title": result.get("section") or result["source"],
                "file": result["source"],
                "section": result.get("section"),
            }
        elif tool_name == "search_wikipedia" and result.get("url"):
            source = {
                "type": "wikipedia",
                "title": result.get("title", ""),
                "url": result["url"],
            }
        else:
            continue

        if source not in sources:
            sources.append(source)

    return sources


def execute_tool(tool_call: ChatCompletionMessageToolCall) -> dict:
    arguments = json.loads(tool_call.function.arguments)
    if tool_call.function.name == "search_local_docs":
        return search_local_docs(arguments["query"])
    if tool_call.function.name == "search_wikipedia":
        return search_wikipedia(arguments["query"])
    
    raise ValueError(f"Unknown tool: {tool_call.function.name}")

