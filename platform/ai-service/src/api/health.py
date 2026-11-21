"""Expose AI-service health and readiness endpoints."""

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from core.database import pool


router = APIRouter()


@router.get("/")
async def root():
    """Return a basic AI-service status message."""

    return {"message": "QuestAI AI service is running"}


@router.get("/health")
async def health_check():
    """Confirm that the AI service is responding."""

    return {"status": "ok"}


@router.get("/ready")
def readiness_check(request: Request):
    """Check database connectivity and application initialization."""

    try:
        # Check PostgreSQL connectivity.
        with pool.connection() as conn:
            conn.execute("SELECT 1")

        # Check that application components initialized.
        if not hasattr(request.app.state, "deep_agent"):
            raise RuntimeError("Main agent is not initialized")

        return {"status": "ready"}

    except Exception:
        return JSONResponse(
            status_code=503,
            content={"status": "not_ready"},
        )