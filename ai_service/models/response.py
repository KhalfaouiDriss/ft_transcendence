from pydantic import BaseModel, Field
from models.question import Question


class QuizResponse(BaseModel):
    questions: list[Question] = Field(min_length=1)
