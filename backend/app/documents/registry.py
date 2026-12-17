"""The supported legal documents, loaded from documents.json at the repository root.

documents.json is the single source of truth for every document's fields. The frontend reads
the same file at build time (frontend/src/lib/documents/load.ts), so nothing is mirrored by hand.

A document's values are a flat dict of strings, keyed by field key. Each document also has two
parties, whose details live under the fixed keys party1Name, party1Title, party1Company,
party1NoticeAddress, and the same for party 2.
"""

import json
from datetime import date
from functools import cache
from typing import Literal

from pydantic import BaseModel, ConfigDict, create_model, model_validator

from app.config import settings

MAX_TEXT_LENGTH = 2000

Values = dict[str, str]

PARTY_DETAILS = (
    ("Name", "Name", "the signer's full name"),
    ("Title", "Title", "the signer's job title"),
    ("Company", "Company", "the company's legal name"),
    ("NoticeAddress", "Notice Address", "an email or postal address for legal notices"),
)


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class FieldDef(_Strict):
    key: str
    label: str
    description: str
    type: Literal["text", "date", "int", "choice"] = "text"
    advanced: bool = False
    default: str = ""
    options: tuple[str, ...] = ()
    min: int | None = None
    max: int | None = None

    @model_validator(mode="after")
    def _check_type_settings(self):
        if self.type == "choice" and self.default not in self.options:
            raise ValueError(f"{self.key}: a choice field needs options that include its default")
        if self.type == "int" and not (
            self.min is not None and self.max is not None and self.min <= int(self.default) <= self.max
        ):
            raise ValueError(f"{self.key}: an int field needs min, max and a default between them")
        return self


class DocumentDef(_Strict):
    id: str
    name: str
    summary: str
    renderer: Literal["mutual-nda", "key-terms"]
    files: dict[str, str]
    parties: tuple[str, str]
    # Every field in order: the document's own fields, then each party's details.
    fields: tuple[FieldDef, ...]

    @property
    def keys(self) -> list[str]:
        return [field.key for field in self.fields]


def _party_fields(roles: tuple[str, str]) -> list[FieldDef]:
    return [
        FieldDef(
            key=f"party{number}{suffix}",
            label=f"{role} {label}",
            description=f"{role}: {description}.",
        )
        for number, role in enumerate(roles, start=1)
        for suffix, label, description in PARTY_DETAILS
    ]


class Registry:
    def __init__(self, raw: dict):
        library: dict = raw["fields"]
        self.shared: tuple[str, ...] = tuple(raw["shared"])
        self.documents: dict[str, DocumentDef] = {}
        for doc in raw["documents"]:
            fields = []
            for ref in doc["fields"]:
                # A field is named by its key, or given as {"key": ..., <overrides>}.
                overrides = {"key": ref} if isinstance(ref, str) else ref
                fields.append(FieldDef(**{**library[overrides["key"]], **overrides}))
            fields += _party_fields(tuple(doc["parties"]))
            definition = DocumentDef(**{**doc, "fields": tuple(fields)})
            if len(set(definition.keys)) != len(definition.keys):
                raise ValueError(f"{definition.id}: duplicate field keys")
            if definition.id in self.documents:
                raise ValueError(f"Duplicate document id {definition.id}")
            self.documents[definition.id] = definition


def load_registry() -> Registry:
    with open(settings.documents_file, encoding="utf-8") as file:
        return Registry(json.load(file))


registry = load_registry()

DocumentId = Literal[tuple(registry.documents)]  # type: ignore[valid-type]


# --- Values -----------------------------------------------------------------------------------


def initial_values(doc: DocumentDef) -> Values:
    return {field.key: field.default for field in doc.fields}


def carry_over(values: Values, new: DocumentDef) -> Values:
    """Values for a new document, keeping the shared details (parties, date, law, courts) given."""
    carried = {
        key: value
        for key, value in values.items()
        if value and key in new.keys and (key in registry.shared or key.startswith("party"))
    }
    return {**initial_values(new), **carried}


def _clean(field: FieldDef, value: object, previous: str) -> str:
    """The LLM's value for one field, checked against the field's type."""
    match field.type:
        case "int":
            try:
                return str(min(field.max, max(field.min, int(value))))
            except (TypeError, ValueError):
                return previous
        case "choice":
            return value if value in field.options else previous
        case "date":
            text = str(value).strip()
            if not text:
                return ""
            try:
                return date.fromisoformat(text).isoformat()
            except ValueError:
                return previous  # not a date: keep what we had
        case _:
            return str(value).strip()[:MAX_TEXT_LENGTH]


def clean_values(doc: DocumentDef, answer: BaseModel, current: Values) -> Values:
    previous = {**initial_values(doc), **current}
    return {field.key: _clean(field, getattr(answer, field.key), previous[field.key]) for field in doc.fields}


# --- What the LLM returns each turn -----------------------------------------------------------

_PYTHON_TYPES = {"text": str, "date": str, "int": int}


@cache
def turn_model(document_id: str | None) -> type[BaseModel]:
    """The LLM's answer for one turn: flat and all required, which suits Structured Outputs.

    `document` comes first, so the model decides which document applies before writing its
    reply. With no document chosen yet, the answer has no fields.
    """
    doc = registry.documents.get(document_id)
    fields: dict = {
        "document": (Literal[(*registry.documents, "none")], ...),
        "reply": (str, ...),
    }
    for field in doc.fields if doc else ():
        python_type = Literal[field.options] if field.type == "choice" else _PYTHON_TYPES[field.type]
        fields[field.key] = (python_type, ...)
    return create_model("Turn", **fields)
