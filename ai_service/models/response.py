from pydantic import BaseModel, Field
from models.question import Question


class QuizResponse(BaseModel):
    questions: list[Question]
