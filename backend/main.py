from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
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
from backend.subscriptions.models import SubscriptionCreateRequest
from backend.subscriptions.store import SubscriptionStore

from backend.eunomia.server import EunomiaServer
from backend.eunomia.api.routers import public_router_factory, admin_router_factory
from backend.skills.router import router as skills_router
from backend.insights.router import router as insights_router
from backend.agent.router import router as agent_router
from backend.datasources.router import router as datasources_router
from backend.agent.tools import mcp

app = FastAPI()

# Enable CORS for embedded widgets
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount MCP Server (Agent Tools)
# Expose MCP via SSE at /mcp/sse
app.mount("/mcp", mcp.http_app(transport='sse'))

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

@app.get("/api/feedback/history")
def get_feedback_history():
    store = FeedbackStore()
    results = store.get_all_feedback()
    return {"status": "success", "data": results}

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

# Subscriptions API

@app.post("/api/subscriptions")
def create_subscription(request: SubscriptionCreateRequest):
    store = SubscriptionStore()
    result = store.create_subscription(
        title=request.title,
        frequency=request.frequency,
        channel=request.channel
    )
    return {"status": "success", "data": result}

@app.get("/api/subscriptions")
def get_subscriptions():
    store = SubscriptionStore()
    result = store.get_all_subscriptions()
    return {"status": "success", "data": result}

@app.delete("/api/subscriptions/{subscription_id}")
def delete_subscription(subscription_id: str):
    store = SubscriptionStore()
    result = store.delete_subscription(subscription_id)
    if result:
        return {"status": "success"}
    else:
        return {"status": "error", "message": "Subscription not found"}

# Skills API
app.include_router(skills_router, prefix="/api")

# Agent API (OpenAI Compatible)
app.include_router(agent_router, prefix="/api")

# Insights API
app.include_router(insights_router, prefix="/api")

# Datasources API
app.include_router(datasources_router, prefix="/api")

# Eunomia API
try:
    eunomia_server = EunomiaServer()
    app.include_router(public_router_factory(eunomia_server), prefix="/api/eunomia")
    app.include_router(admin_router_factory(eunomia_server), prefix="/api/eunomia")
except Exception as e:
    print(f"Warning: Eunomia initialization failed: {e}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
