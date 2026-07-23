"""Quiz response models."""

from pydantic import BaseModel, Field, model_validator


class Question(BaseModel):
    question: str = Field(min_length=1)
    options: list[str] = Field(min_length=4, max_length=4)
    correct_answer: str = Field(min_length=1)
    explanation: str = Field(min_length=1)

    @model_validator(mode="after")
    def validate_answers(self):
        values = [self.question, self.correct_answer, self.explanation, *self.options]
        if any(not value.strip() for value in values):
            raise ValueError("Question fields cannot be blank")
        if len(set(self.options)) != 4:
            raise ValueError("Options must be unique")
        if self.correct_answer not in self.options:
            raise ValueError("correct_answer must be one of the options")
        return self
