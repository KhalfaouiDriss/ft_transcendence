from pydantic import BaseModel


class QuizRequest(BaseModel):
    category: str
    subcategory: str
    number_of_questions: int
    history: list[str]
