from pydantic import BaseModel, Field


class QuizRequest(BaseModel):
    category: str
    subcategory: str
    number_of_questions: int = Field(ge=4, le=10)
