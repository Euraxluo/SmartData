from typing import Dict, Any, List
from pydantic import BaseModel, Field
from google import genai
import os
import json

class FieldMetadata(BaseModel):
    name: str
    description: str
    semantic_type: str # e.g., "currency", "location", "timestamp"

class TableMetadata(BaseModel):
    table_name: str
    description: str
    fields: List[FieldMetadata]

class SemanticLayer:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY")
        if not self.api_key:
             # Fallback or error, for now let's warn
             print("Warning: No GEMINI_API_KEY found.")

        self.client = genai.Client(api_key=self.api_key)

    def enhance_metadata(self, table_name: str, columns: List[str], sample_data: List[Dict]) -> TableMetadata:
        """
        Uses LLM to generate business descriptions for a table.
        """
        prompt = f"""
        Analyze the following database table and provide semantic metadata.

        Table Name: {table_name}
        Columns: {', '.join(columns)}
        Sample Data: {json.dumps(sample_data, default=str)}

        Output JSON format:
        {{
            "table_name": "{table_name}",
            "description": "Business description of what this table contains",
            "fields": [
                {{"name": "col1", "description": "desc", "semantic_type": "type"}}
            ]
        }}
        """

        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt,
                config={
                    'response_mime_type': 'application/json'
                }
            )
            data = json.loads(response.text)
            return TableMetadata(**data)
        except Exception as e:
            print(f"Error enhancing metadata: {e}")
            # Return basic metadata if LLM fails
            return TableMetadata(
                table_name=table_name,
                description="Auto-generated description failed",
                fields=[FieldMetadata(name=c, description="", semantic_type="unknown") for c in columns]
            )
