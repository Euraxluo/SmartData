from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import uvicorn
import os
import asyncio
from dotenv import load_dotenv

# Load env vars from .env and .env.local
load_dotenv()
load_dotenv(".env.local", override=True)

from backend.agent.orchestrator import AgentOrchestrator
from backend.feedback.models import FeedbackRequest
from backend.feedback.store import FeedbackStore

app = FastAPI()

class ChatRequest(BaseModel):
    message: str

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Backend initialized"}

@app.post("/api/chat/stream")
async def chat_stream(request: ChatRequest):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return {"error": "API Key missing"}

    orchestrator = AgentOrchestrator(api_key=api_key)

    async def event_generator():
        async for chunk in orchestrator.stream_chat(request.message):
            yield chunk + "\n"

    return StreamingResponse(event_generator(), media_type="application/json")

@app.post("/api/feedback")
def submit_feedback(request: FeedbackRequest):
    # Initialize store per request to avoid SQLite threading issues
    store = FeedbackStore()
    result = store.save_feedback(
        message_id=request.message_id,
        feedback_type=request.feedback_type,
        comment=request.comment
    )
    return {"status": "success", "data": result}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
