tools = [
    {
        "type": "function",
        "function": {
            "name": "search_local_docs",
            "description": (
                "Searches the indexed local documentation using semantic search. "
                "Pass one natural-language search query in the query field. "
                "Do not pass a file path, line numbers, or other fields."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": (
                            "A natural-language description of the information to find. "
                            "Include relevant topics in this one query; this tool searches "
                            "all indexed documents and does not accept file paths or line numbers."
                        )
                    }
                },
                "required": ["query"],
                "additionalProperties": False
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "search_wikipedia",
            "description": (
                "Searches Wikipedia for relevant information. Pass one natural-language "
                "search query in the query field; do not pass other fields."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The natural-language topic or question to search for."
                    }
                },
                "required": ["query"],
                "additionalProperties": False
            }
        }
    }
]
