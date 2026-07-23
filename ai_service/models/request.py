"""Domain model representing an incoming quiz generation request."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class QuizRequest(BaseModel):
    """
    Input contract for quiz generation.

    This is the ONLY shape the rest of the pipeline (PromptBuilder,
    QuizGenerator) accepts as input. The Streamlit UI is responsible for
    turning raw user selections into this validated object.
    """

    category: str = Field(..., min_length=1, description="Top-level quiz category.")
    subcategory: str = Field(..., min_length=1, description="Specific subcategory within the category.")

    @field_validator("category", "subcategory")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Field must not be blank.")
        return value.strip()
