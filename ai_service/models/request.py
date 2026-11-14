from pydantic import BaseModel, Field


class QuizRequest(BaseModel):
    category: str
    subcategory: str
    number_of_questions: int = Field(ge=4, le=10)
    history: list[str] = Field(
        default_factory=list,
        description="Previous question texts for this category and subcategory, supplied by the backend.",
    )
