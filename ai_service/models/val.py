from pydantic import BaseModel

class QuizValidet(BaseModel):
    category: str
    subcategory: str
