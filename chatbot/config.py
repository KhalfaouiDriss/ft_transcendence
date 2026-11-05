from dotenv import load_dotenv
import os

load_dotenv()

class Settings():
    groq_api_key: str=os.environ.get("GROQ_API_KEY")
    llm_model: str=os.environ.get("LLM_MODEL")
    llm_temperature: float=float(os.environ.get("LLM_TEMPERATURE"))
    llm_max_output_tokens: int=os.environ.get("LLM_MAX_OUTPUT_TOKENS")
    llm_timeout_seconds: int=int(os.environ.get("LLM_TIMEOUT_SECONDS"))
    max_tool_rounds: int=int(os.environ.get("MAX_TOOL_ROUNDS"))
    top_k: int=int(os.environ.get("TOP_K"))


settings = Settings()
def get_settings() -> Settings:
    return settings
