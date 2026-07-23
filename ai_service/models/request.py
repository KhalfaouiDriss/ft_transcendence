"""Incoming API model."""

from pydantic import BaseModel, Field


class QuizRequest(BaseModel):
    category: str = Field(min_length=1, max_length=100)
    subcategory: str = Field(min_length=1, max_length=100)
