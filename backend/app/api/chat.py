"""POST /api/chat: one turn of the AI conversation that fills in the Mutual NDA.

The endpoint is stateless. The browser sends the whole conversation and the current document
each turn, and gets back the assistant's reply and the complete updated document.
"""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from pydantic import AfterValidator, BaseModel, Field

from app.documents import nda
from app.llm import LlmError, LlmNotConfigured, complete_structured

router = APIRouter()

UNAVAILABLE = "The AI assistant is unavailable right now. Please try again."

# Older messages are dropped. Nothing is lost: the whole document is sent every turn.
MAX_MESSAGES = 60


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: Annotated[str, Field(min_length=1, max_length=4000)]


def _iso_date(value: str) -> str:
    date.fromisoformat(value)  # raises ValueError, which FastAPI reports as a 422
    return value


class ChatRequest(BaseModel):
    messages: Annotated[list[ChatMessage], Field(min_length=1)]
    values: nda.NdaValues
    # The user's local date, so "today" means their today rather than the server's.
    today: Annotated[str, AfterValidator(_iso_date)]


class ChatResponse(BaseModel):
    reply: str
    values: nda.NdaValues


# A plain def: FastAPI runs it in a worker thread, so the blocking LLM call doesn't stall others.
@router.post("/chat", response_model=ChatResponse, response_model_by_alias=True)
def chat(request: ChatRequest) -> ChatResponse:
    messages = [
        {"role": "system", "content": nda.system_prompt(request.today, request.values)},
        *(message.model_dump() for message in request.messages[-MAX_MESSAGES:]),
    ]
    try:
        turn = complete_structured(messages, nda.NdaTurn)
    except LlmNotConfigured:
        raise HTTPException(503, "The AI assistant is not set up. Add KILO_API_KEY to .env.")
    except LlmError:
        raise HTTPException(502, UNAVAILABLE)

    # A blank reply would be stored as an empty message, which every later request rejects.
    reply = turn.reply.strip()
    if not reply:
        raise HTTPException(502, UNAVAILABLE)

    return ChatResponse(reply=reply, values=nda.to_values(turn, request.values))
