"""Incoming API model."""

from pydantic import AliasChoices, BaseModel, Field


class QuizRequest(BaseModel):
    category: str = Field(min_length=1, max_length=100)
    subcategory: str = Field(min_length=1, max_length=100)
    number_of_questions: int = Field(
        default=6,
        ge=4,
        le=10,
        validation_alias=AliasChoices("number_of_questions", "nbr_of_question"),
        description="Number of quiz questions to generate (4 to 10).",
    )
