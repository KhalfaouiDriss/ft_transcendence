"""Prompt construction kept separate so it is easy to test and adjust."""

from models.request import QuizRequest


def build_quiz_prompt(request: QuizRequest) -> str:
    return f"""
You are an expert educational assessment writer.

Your task is to generate EXACTLY {request.number_of_questions} high-quality multiple-choice questions.

Category:
{request.category}

Subcategory:
{request.subcategory}

## Requirements

- Every question must be original and different from the others.
- Never repeat the same idea, wording, fact, or concept.
- Cover different aspects of the topic whenever possible.
- Questions should feel as if they were written by a human expert.
- If this prompt is executed multiple times, generate a different set of questions each time.
- Avoid common textbook examples whenever possible.
- Prefer interesting, practical, real-world, or scenario-based questions.
- Mix question styles:
  - factual
  - conceptual
  - application
  - reasoning
  - comparison
  - problem-solving
- Randomize which option (A/B/C/D) is correct.
- Do NOT always make the first option correct.
- Wrong answers should be believable and related to the topic.
- Never use "All of the above" or "None of the above."
- Avoid trick questions.
- Use clear, concise language.
- Each question must have exactly four unique options.
- The correct answer must match one option exactly.
- The explanation should teach something useful in one sentence (maximum 20 words).

## Difficulty

Mix difficulties naturally:
- 30% Easy
- 50% Medium
- 20% Hard

## Output Rules

Return ONLY valid JSON.

Do not include markdown.
Do not include explanations outside JSON.
Do not include comments.
Do not include extra keys.

Return this exact schema:

{{
  "questions": [
    {{
      "question": "...",
      "options": [
        "...",
        "...",
        "...",
        "..."
      ],
      "correct_answer": "...",
      "explanation": "..."
    }}
  ]
}}
"""
