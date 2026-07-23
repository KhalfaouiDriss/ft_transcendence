## Architecture

```
Spring Boot (or any client)
    ↓  POST /api/quiz/generate  { category, subcategory }
FastAPI (api/main.py)
    ↓
QuizRequest (Pydantic)
    ↓
PromptBuilder
    ↓
LLMClient   (only module that knows about OpenRouter)
    ↓
Validator   (safely extracts + parses JSON)
    ↓
QuizResponse (Pydantic)
    ↓
FastAPI wraps it as QuizGenerationResponse
    ↓
JSON back to Spring Boot
```
