from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    """Reports that the backend is up."""
    return {"status": "ok"}
