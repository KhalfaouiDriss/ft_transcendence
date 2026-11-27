from pydantic import BaseModel
from models.question import Question


class QuizResponse(BaseModel):
    questions: list[Question]
