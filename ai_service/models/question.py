from pydantic import BaseModel

class Question(BaseModel):
    question: str
    choices: list[str]
    answer: str