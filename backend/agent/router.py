from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Union
import json
import time
import os
import uuid
import asyncio
from backend.agent.orchestrator import AgentOrchestrator

router = APIRouter()

class Message(BaseModel):
    role: str
    content: str

class ChatCompletionRequest(BaseModel):
    model: str = "default"
    messages: List[Message]
    stream: bool = False

async def _generate_simulated_chat_stream(request: ChatCompletionRequest):
    """
    Simulates a chat stream when no API key is present.
    """
    chat_id = f"chatcmpl-{uuid.uuid4()}"
    created_time = int(time.time())

    user_msg = request.messages[-1].content if request.messages else ""

    # 1. Determine Scenario
    scenario = "default"
    if "装载率" in user_msg or "loading" in user_msg.lower():
        scenario = "loading"
    elif "时效" in user_msg or "delay" in user_msg.lower() or "延误" in user_msg:
        scenario = "delay"
    elif "滞留" in user_msg or "retention" in user_msg.lower():
        scenario = "retention"

    # 2. Prepare Content Blocks
    blocks = []

    # Block A: Planning (Always show thinking first)
    plan_steps = []
    if scenario == "loading":
        plan_steps = [
            {"id": 1, "title": "识别用户意图", "status": "completed", "description": "分析用户查询重点为装载率趋势"},
            {"id": 2, "title": "查询数据仓库", "status": "completed", "description": "正在检索 T_WAYBILL_DETAIL_H 表...", "details": {"dataSource": "T_WAYBILL_DETAIL_H", "reasoning": "获取近7天各分拨中心发车数据"}},
            {"id": 3, "title": "计算装载率指标", "status": "completed", "description": "聚合计算 (实载体积 / 核定体积) * 100%"},
            {"id": 4, "title": "异常检测", "status": "loading", "description": "对比历史同期数据，识别波动异常"}
        ]
    elif scenario == "delay":
        plan_steps = [
            {"id": 1, "title": "解析查询范围", "status": "completed", "description": "定位查询对象为分拨中心进出港时效"},
            {"id": 2, "title": "获取时效数据", "status": "completed", "description": "检索 T_TMS_DISPATCH_ORDER 表", "details": {"dataSource": "T_TMS_DISPATCH_ORDER", "reasoning": "筛选近24小时签收延误订单"}},
            {"id": 3, "title": "归因分析", "status": "loading", "description": "关联 GPS 数据分析车辆滞留原因"}
        ]
    else:
        plan_steps = [
            {"id": 1, "title": "理解对话上下文", "status": "completed", "description": "正在分析用户输入..."},
            {"id": 2, "title": "检索相关技能", "status": "completed", "description": "匹配系统预置工具库"},
        ]

    blocks.append(f"```json\n{{\"plan\": {json.dumps(plan_steps)}}}\n```\n\n")

    # Block B: Introduction Text
    if scenario == "loading":
        blocks.append("根据系统数据显示，**浙江省区**整体装载率在过去一周呈现**轻微下降**趋势。以下是详细分析：\n\n")
    elif scenario == "delay":
        blocks.append("我为您查询了当前的分拨中心时效数据。目前**杭州分拨**存在部分线路延误情况，请注意。\n\n")
    else:
        blocks.append(f"收到您的消息：\"{user_msg}\"。\n\n由于未配置 `GEMINI_API_KEY`，系统处于**演示模式**。我可以模拟展示系统的数据分析能力。\n\n")

    # Block C: Charts
    if scenario == "loading":
        chart_data = {
            "type": "line",
            "data": [
                {"name": "周一", "value": 88},
                {"name": "周二", "value": 86},
                {"name": "周三", "value": 85},
                {"name": "周四", "value": 82},
                {"name": "周五", "value": 78},
                {"name": "周六", "value": 80},
                {"name": "周日", "value": 79}
            ]
        }
        blocks.append(f"```chart\n{json.dumps(chart_data)}\n```\n\n")
        blocks.append("从图表中可以看出，**周五**的装载率最低（78%），主要受**宁波-温州**线路货量不足影响。\n\n")
    elif scenario == "delay":
        chart_data = {
            "type": "bar",
            "data": [
                {"name": "杭州", "value": 12},
                {"name": "宁波", "value": 5},
                {"name": "温州", "value": 3},
                {"name": "金华", "value": 8}
            ]
        }
        blocks.append(f"```chart\n{json.dumps(chart_data)}\n```\n\n")
        blocks.append("数据显示，**杭州分拨中心**目前的延误订单数最高（12单），主要是由于昨晚的设备故障导致。\n\n")

    # Block D: Subscriptions / Alerts
    if scenario == "loading":
        sub_config = {
            "title": "装载率跌破80%预警",
            "frequency": "实时",
            "channel": "APP推送"
        }
        blocks.append(f"```subscription\n{json.dumps(sub_config)}\n```\n")
    elif scenario == "delay":
         sub_config = {
            "title": "分拨延误监控 (杭州)",
            "frequency": "每小时",
            "channel": "短信 + APP"
        }
         blocks.append(f"```subscription\n{json.dumps(sub_config)}\n```\n")

    # Stream the blocks
    for block in blocks:
        # Split large blocks into smaller chunks for realistic typing effect
        # But keep JSON blocks atomic or split carefully?
        # For safety, we stream JSON blocks as single chunks or fast chunks, text as slow chunks.

        if block.startswith("```"):
             # Send structural blocks faster
            response_chunk = {
                "id": chat_id,
                "object": "chat.completion.chunk",
                "created": created_time,
                "model": request.model,
                "choices": [{"index": 0, "delta": { "content": block }, "finish_reason": None}]
            }
            yield f"data: {json.dumps(response_chunk)}\n\n"
            await asyncio.sleep(0.2)
        else:
            # Text typing effect
            words = block.split(" ")
            for i, word in enumerate(words):
                content = word + (" " if i < len(words) - 1 else "")
                response_chunk = {
                    "id": chat_id,
                    "object": "chat.completion.chunk",
                    "created": created_time,
                    "model": request.model,
                    "choices": [{"index": 0, "delta": { "content": content }, "finish_reason": None}]
                }
                yield f"data: {json.dumps(response_chunk)}\n\n"
                await asyncio.sleep(0.05)

    # Final chunk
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

@router.post("/v1/chat/completions")
async def chat_completions(request: ChatCompletionRequest):
    api_key = os.environ.get("GEMINI_API_KEY")

    # Fallback to simulation if API Key is missing
    if not api_key:
        if request.stream:
             return StreamingResponse(_generate_simulated_chat_stream(request), media_type="text/event-stream")
        else:
             # Non-streaming simulation
             return {
                "id": f"chatcmpl-{uuid.uuid4()}",
                "object": "chat.completion",
                "created": int(time.time()),
                "model": request.model,
                "choices": [{
                    "index": 0,
                    "message": {
                        "role": "assistant",
                        "content": "**[Demo Mode]** API Key missing. Simulation active."
                    },
                    "finish_reason": "stop"
                }],
                "usage": {
                    "prompt_tokens": 0,
                    "completion_tokens": 0,
                    "total_tokens": 0
                }
            }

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
