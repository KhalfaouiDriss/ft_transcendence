"""Prompt construction for the quiz-generation model."""

from textwrap import dedent


def build_quiz_prompt(category: str, subcategory: str, number_of_questions: int) -> str:
    """Build the JSON-only quiz-generation instruction sent to the LLM."""
    return dedent(
        f"""
        You are an expert quiz designer. Create an accurate, engaging multiple-choice quiz.

        Topic:
        - Category: {category}
        - Subcategory: {subcategory}

        Create exactly {number_of_questions} questions about the subcategory.

        Rules:
        - Keep every question factual, clear, and unambiguous.
        - Do not repeat a question, fact, concept, or wording.
        - Vary the questions across factual, conceptual, practical, and reasoning knowledge when appropriate.
        - Each question must have exactly four distinct choices.
        - Each question must have exactly one objectively correct choice.
        - Make the three incorrect choices plausible and related to the topic.
        - Do not use "All of the above", "None of the above", trick questions, option labels, or answer indexes.
        - Randomize the position of the correct choice across questions.

        Return only valid JSON, with no Markdown, comments, prose, or extra fields.
        Use this exact schema:
        {{
          "questions": [
            {{
              "question": "Question text",
              "choices": ["Choice 1", "Choice 2", "Choice 3", "Choice 4"],
              "answer": "Exact text of the correct choice"
            }}
          ]
        }}

        Before responding, verify that there are exactly {number_of_questions} questions,
        every choices array has four unique strings, and every answer exactly matches one choice.
        """
    ).strip()
