"""Domain model representing a single quiz question."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator, model_validator


class Question(BaseModel):
    """
    A single multiple-choice quiz question.

    Invariants enforced by validation:
    - Exactly 4 answer options.
    - `correct_answer` must be one of the 4 options (exact string match).
    - No empty strings anywhere.
    """

    question: str = Field(..., min_length=1, description="The question text.")
    options: list[str] = Field(..., description="Exactly 4 answer options.")
    correct_answer: str = Field(..., description="Must match one of `options` exactly.")
    explanation: str = Field(..., min_length=1, description="Short explanation of the answer.")

    @field_validator("question", "correct_answer", "explanation")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Field must not be blank.")
        return value.strip()

    @field_validator("options")
    @classmethod
    def exactly_four_non_empty_options(cls, value: list[str]) -> list[str]:
        if len(value) != 4:
            raise ValueError(f"Expected exactly 4 options, got {len(value)}.")
        cleaned = [opt.strip() for opt in value]
        if any(not opt for opt in cleaned):
            raise ValueError("Options must not contain empty strings.")
        if len(set(cleaned)) != 4:
            raise ValueError("Options must be unique.")
        return cleaned

    @model_validator(mode="after")
    def correct_answer_must_be_in_options(self) -> "Question":
        if self.correct_answer not in self.options:
            raise ValueError(
                f"correct_answer '{self.correct_answer}' is not present in options {self.options}."
            )
        return self