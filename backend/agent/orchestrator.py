import asyncio
from typing import AsyncGenerator, Dict, Any, List
import json
import uuid

# We will use Google GenAI directly for the Orchestrator for simplicity,
# but calling the tools we defined via function calling.
from google import genai
from google.genai import types
from backend.agent.tools import mcp, list_tables, get_table_schema, query_data, enrich_metadata, save_skill
from backend.skills.store import SkillStore

class AgentOrchestrator:
    def __init__(self, api_key: str):
        self.client = genai.Client(api_key=api_key)
        self.skill_store = SkillStore()

        # Define Tools for Gemini
        # FastMCP tools to Gemini Tool format conversion manually or via helper?
        # FastMCP doesn't auto-export to Gemini format yet easily.
        # We will manually define the schema for Gemini for the core tools.

        self.tools = [
            types.Tool(function_declarations=[
                types.FunctionDeclaration(
                    name="list_tables",
                    description="List all available tables in the warehouse.",
                    parameters=types.Schema(type="OBJECT", properties={})
                ),
                types.FunctionDeclaration(
                    name="get_table_schema",
                    description="Get schema (columns) for a specific table.",
                    parameters=types.Schema(
                        type="OBJECT",
                        properties={
                            "table_name": types.Schema(type="STRING"),
                            "principal": types.Schema(type="STRING", description="User role, e.g. 'user:analyst'")
                        },
                        required=["table_name"]
                    )
                ),
                types.FunctionDeclaration(
                    name="query_data",
                    description="Execute a SQL query to retrieve data.",
                    parameters=types.Schema(
                        type="OBJECT",
                        properties={
                            "sql": types.Schema(type="STRING"),
                            "principal": types.Schema(type="STRING")
                        },
                        required=["sql"]
                    )
                ),
                 types.FunctionDeclaration(
                    name="enrich_metadata",
                    description="Get AI-enhanced business description for a table.",
                    parameters=types.Schema(
                        type="OBJECT",
                        properties={
                            "table_name": types.Schema(type="STRING")
                        },
                        required=["table_name"]
                    )
                )
            ])
        ]

        self.model = "gemini-2.0-flash"

    async def stream_chat(self, user_message: str, history: List[Dict] = []) -> AsyncGenerator[str, None]:
        """
        Main entry point. Streams chunks of text + special JSON events for UI.
        """

        # 1. Clarification Phase (Simplified)
        # In a real agent, we might check if clarification is needed first.

        # 2. Planning Phase
        # We ask the model to generate a plan first if the task is complex.

        system_instruction = """
        You are an intelligent Data Agent.
        Your goal is to help users query data, analyze trends, and manage skills.

        PROTOCOL:
        1. If the user asks a complex question, first OUTLINE your plan in a JSON block:
           ```json
           {"plan": [{"id": 1, "title": "Step 1"}]}
           ```
        2. Use the provided tools (list_tables, query_data) to fetch info.
        3. Always check schema permissions before querying.
        4. Output final answer in Markdown.
        5. If you generate a chart, output a JSON block:
           ```chart
           {"type": "bar", "data": [...]}
           ```
        """

        chat = self.client.chats.create(
            model=self.model,
            config=types.GenerateContentConfig(
                tools=self.tools,
                system_instruction=system_instruction,
                temperature=0.0
            )
        )

        # Send message
        response = await chat.send_message(user_message)

        # Handle Tool Calls (Simple Loop)
        # Note: 'response' might contain function calls.
        # We need to iterate until we get text.

        # Since we want STREAMING, we should actually use send_message_stream?
        # But handling tool calls in stream is complex in basic Gemini SDK.
        # For this prototype, let's do:
        # 1. Non-streaming tool execution loop.
        # 2. Streaming final response.

        # Current Gemini SDK structure for manual tool execution:
        current_response = response

        while current_response.function_calls:
            for call in current_response.function_calls:
                # Notify UI we are executing a tool
                yield json.dumps({"type": "status", "content": f"Executing {call.name}..."})

                # Execute tool
                result = await self._execute_tool(call.name, call.args)

                # Send result back to model
                current_response = await chat.send_message(
                    types.Part.from_function_response(
                        name=call.name,
                        response={"result": result}
                    )
                )

        # Final Text Response
        # If we could stream this part, it would be better.
        # But 'current_response' is already the final response object here.
        if current_response.text:
            yield json.dumps({"type": "text", "content": current_response.text})

    async def _execute_tool(self, name: str, args: dict):
        if name == "list_tables":
            return list_tables()
        elif name == "get_table_schema":
            return get_table_schema(args.get("table_name"), args.get("principal", "user:analyst"))
        elif name == "query_data":
            return query_data(args.get("sql"), args.get("principal", "user:analyst"))
        elif name == "enrich_metadata":
            return enrich_metadata(args.get("table_name"))
        return "Unknown tool"
