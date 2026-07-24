"""Incoming API model."""

from pydantic import BaseModel, Field


class QuizRequest(BaseModel):
    category: str = Field(min_length=1, max_length=100)
    subcategory: str = Field(min_length=1, max_length=100)
    number_of_questions: int = Field(
        default=6,
        ge=4,
        le=10,
    )
