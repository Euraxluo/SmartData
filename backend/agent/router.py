from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Union
import json
import time
import os
import uuid
from backend.agent.orchestrator import AgentOrchestrator

router = APIRouter()

class Message(BaseModel):
    role: str
    content: str

class ChatCompletionRequest(BaseModel):
    model: str = "default"
    messages: List[Message]
    stream: bool = False

@router.post("/v1/chat/completions")
async def chat_completions(request: ChatCompletionRequest):
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="API Key missing")

    if not request.messages:
         raise HTTPException(status_code=400, detail="No messages found")

    orchestrator = AgentOrchestrator(api_key=api_key)

    async def event_generator():
        chat_id = f"chatcmpl-{uuid.uuid4()}"
        created_time = int(time.time())

        # Convert Pydantic models to dicts for Orchestrator
        messages_dicts = [m.model_dump() for m in request.messages]

        # We will stream the response from orchestrator and convert to OpenAI chunks
        async for chunk_str in orchestrator.stream_chat(messages_dicts):
            try:
                chunk_data = json.loads(chunk_str)
                content = ""

                if chunk_data.get("type") == "text":
                    content = chunk_data.get("content", "")
                elif chunk_data.get("type") == "status":
                    content = f"\n*[{chunk_data.get('content')}]*\n"
                elif chunk_data.get("type") == "plan":
                     # Handle plan by wrapping in JSON block for frontend parser
                     plan_wrapper = {"plan": chunk_data.get("plan")}
                     content = f"\n```json\n{json.dumps(plan_wrapper)}\n```\n"

                if content:
                    response_chunk = {
                        "id": chat_id,
                        "object": "chat.completion.chunk",
                        "created": created_time,
                        "model": request.model,
                        "choices": [
                            {
                                "index": 0,
                                "delta": { "content": content },
                                "finish_reason": None
                            }
                        ]
                    }
                    yield f"data: {json.dumps(response_chunk)}\n\n"
            except Exception as e:
                print(f"Error processing chunk: {e}")
                continue

        # Final chunk to signal done
        final_chunk = {
            "id": chat_id,
            "object": "chat.completion.chunk",
            "created": created_time,
            "model": request.model,
            "choices": [
                {
                    "index": 0,
                    "delta": {},
                    "finish_reason": "stop"
                }
            ]
        }
        yield f"data: {json.dumps(final_chunk)}\n\n"
        yield "data: [DONE]\n\n"

    if request.stream:
        return StreamingResponse(event_generator(), media_type="text/event-stream")
    else:
        # Non-streaming implementation (accumulate everything)
        full_content = ""
        # Convert Pydantic models to dicts for Orchestrator
        messages_dicts = [m.model_dump() for m in request.messages]

        async for chunk_str in orchestrator.stream_chat(messages_dicts):
             try:
                chunk_data = json.loads(chunk_str)
                if chunk_data.get("type") == "text":
                    full_content += chunk_data.get("content", "")
                elif chunk_data.get("type") == "status":
                     full_content += f"\n*[{chunk_data.get('content')}]*\n"
             except:
                 pass

        return {
            "id": f"chatcmpl-{uuid.uuid4()}",
            "object": "chat.completion",
            "created": int(time.time()),
            "model": request.model,
            "choices": [{
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": full_content
                },
                "finish_reason": "stop"
            }],
            "usage": {
                "prompt_tokens": 0,
                "completion_tokens": 0,
                "total_tokens": 0
            }
        }
