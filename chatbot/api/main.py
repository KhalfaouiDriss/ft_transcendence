import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from models.chat_request import ChatRequest
from models.chat_response import ChatResponse
from services.chat_service import chat
from services.errors import ChatbotError
from services.ingestion import build_index


logger = logging.getLogger("api.main")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    chunk_count = build_index()
    logger.info("Built the local document index with %d chunks", chunk_count)
    yield


app = FastAPI(title="Aitquiz Chatbot API", lifespan=lifespan)


@app.post("/api/chat", response_model=ChatResponse)
def send_chat_message(request: ChatRequest) -> ChatResponse:
    result = chat(request.message)
    return ChatResponse(
        answer=result["answer"],
        sources=result["sources"],
        tools=result["tools"],
    )


@app.exception_handler(ChatbotError)
def chatbot_error_handler(_request: Request, exc: ChatbotError):
    logger.warning(
        "Chatbot request failed (%s, code=%s): %s",
        type(exc).__name__,
        exc.code,
        str(exc),
        exc_info=(type(exc), exc, exc.__traceback__),
    )
    return JSONResponse(
        status_code=exc.http_status,
        content={"error": {"code": exc.code, "message": exc.user_message}},
    )


@app.exception_handler(RequestValidationError)
def validation_error_handler(_request: Request, exc: RequestValidationError):
    # Log field paths and validation reasons without logging submitted values,
    # which may contain private user messages.
    details = [
        {
            "location": error.get("loc"),
            "message": error.get("msg"),
            "type": error.get("type"),
        }
        for error in exc.errors()
    ]
    logger.warning("Request validation failed: %s", details)

    return JSONResponse(
        status_code=422,
        content={"error": {"code": "INVALID_REQUEST", "message": "The request is invalid."}},
    )


@app.exception_handler(Exception)
def unexpected_error_handler(_request: Request, exc: Exception):
    logger.error(
        "Unexpected error while handling request",
        exc_info=(type(exc), exc, exc.__traceback__),
    )
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL_ERROR", "message": "An unexpected error occurred."}},
    )
