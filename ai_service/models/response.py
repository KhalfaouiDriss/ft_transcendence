"""Domain model representing the fully validated quiz output."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator

from models.question import Question


class QuizResponse(BaseModel):
    """
    Final, validated output of the quiz generation pipeline.

    Guaranteed by validation to contain exactly 10 well-formed questions
    before it ever reaches the Streamlit UI.
    """

    questions: list[Question] = Field(..., description="Exactly 10 quiz questions.")

    @field_validator("questions")
    @classmethod
    def exactly_ten_questions(cls, value: list[Question]) -> list[Question]:
        if len(value) != 10:
            raise ValueError(f"Expected exactly 10 questions, got {len(value)}.")
        return value
