from pydantic import BaseModel, Field


class Question(BaseModel):
    question: str
    choices: list[str] = Field(min_length=4, max_length=4)
    answer: str
