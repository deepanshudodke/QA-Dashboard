"""
Webhook service to ping external services when questions are answered.
"""
import httpx
import os
from dotenv import load_dotenv
from typing import Optional
import asyncio

load_dotenv()

WEBHOOK_URL = os.getenv("WEBHOOK_URL", "")

async def send_webhook(question_id: int, question_message: str, status: str):
    """
    Send webhook notification when a question status changes.
    Only makes network calls if WEBHOOK_URL is explicitly configured.
    By default, runs in local-only mode (no network calls).
    """
    # Skip webhook if not configured - local-only mode
    if not WEBHOOK_URL or WEBHOOK_URL.strip() == "":
        return
    
    payload = {
        "event": "question_status_changed",
        "question_id": question_id,
        "question_message": question_message,
        "status": status,
        "timestamp": str(asyncio.get_event_loop().time())
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                WEBHOOK_URL,
                json=payload,
                timeout=5.0
            )
            response.raise_for_status()
    except Exception as e:
        # Log error but don't fail the request
        print(f"Webhook failed: {e}")

