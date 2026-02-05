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

    async def stream_chat(self, messages: List[Dict[str, str]]) -> AsyncGenerator[str, None]:
        """
        Main entry point. Streams chunks of text + special JSON events for UI.
        Accepts full conversation history (OpenAI format).
        """
        if not messages:
             return

        # Separate history and last message
        last_message_obj = messages[-1]
        last_message_content = last_message_obj.get("content", "")

        # Convert history (excluding last message) to Gemini format
        history_messages = messages[:-1]
        gemini_history = []

        for msg in history_messages:
            role = msg.get("role")
            content = msg.get("content", "")

            # Map OpenAI roles to Gemini roles
            if role == "user":
                gemini_role = "user"
            elif role == "assistant" or role == "model":
                gemini_role = "model"
            else:
                # Skip system messages in history for now, or you could prepend them to system instructions
                continue

            gemini_history.append(types.Content(
                role=gemini_role,
                parts=[types.Part.from_text(text=content)]
            ))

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
        6. If the user's request is ambiguous, ask for clarification using a JSON block:
           ```clarification
           {
             "question": "Clarification question here?",
             "options": [
               {"label": "Option A", "value": "User meant A"},
               {"label": "Option B", "value": "User meant B"}
             ]
           }
           ```
        7. If you detect data that should be monitored (e.g., volatile metrics), suggest a subscription:
           ```subscription
           {
             "title": "Daily Loading Rate Alert",
             "frequency": "Daily",
             "channel": "System"
           }
           ```
        """

        chat = self.client.aio.chats.create(
            model=self.model,
            history=gemini_history,
            config=types.GenerateContentConfig(
                tools=self.tools,
                system_instruction=system_instruction,
                temperature=0.0
            )
        )

        # Send message
        try:
            response = await chat.send_message(last_message_content)
        except Exception as e:
            yield json.dumps({"type": "text", "content": f"Error calling Gemini: {str(e)}"})
            return

        # Handle Tool Calls (Simple Loop)
        current_response = response

        while current_response.function_calls:
            function_responses = []
            for call in current_response.function_calls:
                # Notify UI we are executing a tool
                yield json.dumps({"type": "status", "content": f"Executing {call.name}..."})

                # Execute tool
                result = await self._execute_tool(call.name, call.args)

                # Collect response
                function_responses.append(
                    types.Part.from_function_response(
                        name=call.name,
                        response={"result": result}
                    )
                )

            # Send all results back to model
            current_response = await chat.send_message(function_responses)

        # Final Text Response
        if current_response.text:
            yield json.dumps({"type": "text", "content": current_response.text})

    async def _execute_tool(self, name: str, args: dict):
        if name == "list_tables":
            return list_tables.fn()
        elif name == "get_table_schema":
            return get_table_schema.fn(args.get("table_name"), args.get("principal", "user:analyst"))
        elif name == "query_data":
            return query_data.fn(args.get("sql"), args.get("principal", "user:analyst"))
        elif name == "enrich_metadata":
            return enrich_metadata.fn(args.get("table_name"))
        return "Unknown tool"
