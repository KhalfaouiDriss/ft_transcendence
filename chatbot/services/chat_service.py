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
    tool_results = []

    for i in range(settings.max_tool_rounds):
        response = request_completion(client, messages)

        if not response.tool_calls:
            return {
                "response": response.content,
            }

        messages.append(response.model_dump(exclude_none=True))

        for tool_call in response.tool_calls:
            tool_result = execute_tool(tool_call)
            tool_results.append(tool_result)

            messages.append({
                "role": "tool",
                "name": tool_call.function.name,
                "tool_call_id": tool_call.id,
                "content": json.dumps(tool_result)
            })

    raise LLMError("Maximum tool rounds reached without a final response.")


def execute_tool(tool_call: ChatCompletionMessageToolCall) -> dict:
    arguments = json.loads(tool_call.function.arguments)
    if tool_call.function.name == "search_local_docs":
        return search_local_docs(arguments["query"])
    if tool_call.function.name == "search_wikipedia":
        return search_wikipedia(arguments["query"])
    
    raise ValueError(f"Unknown tool: {tool_call.function.name}")

