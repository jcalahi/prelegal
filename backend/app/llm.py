"""Calls the LLM: gpt-6-luna through the Kilo AI Gateway, served by Cerebras, via LiteLLM.

This is the only module that talks to the LLM. It knows nothing about legal documents.
"""

import logging

from litellm import completion
from pydantic import BaseModel, ValidationError

from app.config import settings

logger = logging.getLogger(__name__)

# Kilo names models "vendor/model". LiteLLM's "openai/" prefix selects its OpenAI-compatible
# client and is stripped before the request, so the vendor prefix appears twice here.
MODEL = "openai/openai/gpt-6-luna"
API_BASE = "https://ai-gateway.kilo.ai/api/v1"
EXTRA_BODY = {"provider": {"order": ["cerebras"]}}
TIMEOUT_SECONDS = 60


class LlmError(Exception):
    """The LLM could not produce a usable answer."""


class LlmNotConfigured(LlmError):
    """KILO_API_KEY is not set."""


def complete_structured[T: BaseModel](messages: list[dict[str, str]], response_model: type[T]) -> T:
    """Returns the LLM's answer as an instance of response_model (Structured Outputs).

    Malformed output is retried once. Other failures (network, auth, rate limits) are logged
    and raised as LlmError, without details that could leak to the user.
    """
    if not settings.kilo_api_key:
        raise LlmNotConfigured("KILO_API_KEY is not set")

    for attempt in (1, 2):
        try:
            response = completion(
                model=MODEL,
                messages=messages,
                response_format=response_model,
                reasoning_effort="low",
                extra_body=EXTRA_BODY,
                api_base=API_BASE,
                api_key=settings.kilo_api_key,
                timeout=TIMEOUT_SECONDS,
            )
            return response_model.model_validate_json(response.choices[0].message.content)
        except ValidationError:
            logger.warning("LLM returned malformed output (attempt %d)", attempt, exc_info=True)
        except Exception as error:
            logger.exception("LLM call failed")
            raise LlmError("LLM call failed") from error
    raise LlmError("LLM returned malformed output twice")
