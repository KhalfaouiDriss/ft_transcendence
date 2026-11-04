from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    groq_api_key: str
    llm_model: str
    llm_reasoning_effort: str
    llm_temperature: float
    llm_max_output_tokens: int
    llm_timeout_seconds: int
    max_tool_rounds: int
    top_k: int

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

settings = Settings()
def get_settings() -> Settings:
    return settings
