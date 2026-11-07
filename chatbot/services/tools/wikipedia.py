import requests
from config import get_settings


HEADERS = {
    "User-Agent": "ft-transcendence-chatbot/1.0"
}


def search_wikipedia(query: str) -> dict:
    if not query.strip():
        raise ValueError("Wikipedia search query cannot be empty")

    api_url = get_settings().wikipedia_api_url

    try:
        # Step 1: Search for relevant Wikipedia articles
        search_response = requests.get(
            api_url,
            params={
                "action": "query",
                "list": "search",
                "srsearch": query,
                "srlimit": 3,
                "format": "json"
            },
            headers=HEADERS,
            timeout=10
        )

        search_response.raise_for_status()
        search_data = search_response.json()

        search_results = search_data["query"]["search"]

        if not search_results:
            return {
                "query": query,
                "results": []
            }

        # Step 2: Retrieve article content
        page_ids = "|".join(
            str(result["pageid"]) for result in search_results
        )

        content_response = requests.get(
            api_url,
            params={
                "action": "query",
                "pageids": page_ids,
                "prop": "extracts|info",
                "explaintext": 1,
                "exintro": 1,
                "inprop": "url",
                "exchars": 2000,
                "format": "json"
            },
            headers=HEADERS,
            timeout=10
        )

        content_response.raise_for_status()
        content_data = content_response.json()

        pages = content_data["query"]["pages"]

        # Step 3: Format the results
        results = []

        for page in pages.values():
            results.append({
                "title": page["title"],
                "content": page.get("extract", ""),
                "url": page.get("fullurl", "")
            })

        return {
            "query": query,
            "results": results
        }

    except requests.Timeout as e:
        raise RuntimeError("Wikipedia request timed out") from e

    except requests.RequestException as e:
        raise RuntimeError("Could not connect to Wikipedia") from e

    except (KeyError, ValueError) as e:
        raise RuntimeError("Invalid response received from Wikipedia") from e
