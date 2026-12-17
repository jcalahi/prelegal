"""POST /api/chat: one turn of the AI conversation that chooses and fills in a legal document.

The endpoint is stateless. The browser sends the whole conversation, the chosen document (or
null before one is chosen) and its current values each turn, and gets back the assistant's
reply, the document and its complete updated values.
"""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from pydantic import AfterValidator, BaseModel, Field, StringConstraints, model_validator

from app.documents.prompt import build_system_prompt
from app.documents.registry import (
    MAX_TEXT_LENGTH,
    DocumentDef,
    DocumentId,
    Values,
    carry_over,
    clean_values,
    initial_values,
    registry,
    turn_model,
)
from app.llm import LlmError, LlmNotConfigured, complete_structured

router = APIRouter()

UNAVAILABLE = "The AI assistant is unavailable right now. Please try again."

# Older messages are dropped. Nothing is lost: the whole document is sent every turn.
MAX_MESSAGES = 60
MAX_MESSAGE_LENGTH = 4000  # characters; the frontend limits what the user types to the same


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: Annotated[str, Field(min_length=1, max_length=MAX_MESSAGE_LENGTH)]


def _iso_date(value: str) -> str:
    date.fromisoformat(value)  # raises ValueError, which FastAPI reports as a 422
    return value


class ChatRequest(BaseModel):
    messages: Annotated[list[ChatMessage], Field(min_length=1)]
    document: DocumentId | None
    values: dict[str, Annotated[str, StringConstraints(max_length=MAX_TEXT_LENGTH)]]
    # The user's local date, so "today" means their today rather than the server's.
    today: Annotated[str, AfterValidator(_iso_date)]

    @model_validator(mode="after")
    def _values_match_document(self):
        doc = registry.documents.get(self.document)
        unknown = set(self.values) - set(doc.keys if doc else ())
        if unknown:
            raise ValueError(f"Unknown fields for this document: {', '.join(sorted(unknown))}")
        return self


class ChatResponse(BaseModel):
    reply: str
    document: DocumentId | None
    values: Values


def _ask(
    doc: DocumentDef | None, values: Values, request: ChatRequest, **prompt_options
) -> BaseModel:
    prompt = build_system_prompt(doc, values, request.today, **prompt_options)
    messages = [
        {"role": "system", "content": prompt},
        *(message.model_dump() for message in request.messages[-MAX_MESSAGES:]),
    ]
    try:
        return complete_structured(messages, turn_model(doc.id if doc else None))
    except LlmNotConfigured:
        raise HTTPException(503, "The AI assistant is not set up. Add KILO_API_KEY to .env.")
    except LlmError:
        raise HTTPException(502, UNAVAILABLE)


# A plain def: FastAPI runs it in a worker thread, so the blocking LLM call doesn't stall others.
@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    doc = registry.documents.get(request.document)
    values = {**initial_values(doc), **request.values} if doc else {}

    answer = _ask(doc, values, request)

    chosen = registry.documents.get(answer.document)  # None for "none"
    if chosen is not None and chosen is not doc:
        # The user chose a document, or switched to another one. Ask again with the new
        # document's fields, so the reply and the values both belong to it. The second answer
        # cannot switch again; the LLM can never unselect a document either (only Start over).
        values = carry_over(values, chosen)
        answer = _ask(chosen, values, request, just_chosen=True, previous=doc)
        doc = chosen

    # A blank or overlong reply would be stored as a message that every later request rejects.
    reply = answer.reply.strip()[:MAX_MESSAGE_LENGTH]
    if not reply:
        raise HTTPException(502, UNAVAILABLE)

    if doc is None:
        return ChatResponse(reply=reply, document=None, values={})
    return ChatResponse(reply=reply, document=doc.id, values=clean_values(doc, answer, values))
