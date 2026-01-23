from typing import Dict, Any, List
from google import genai
import os
import json

class SemanticLayer:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY")
        if not self.api_key:
             print("Warning: No GEMINI_API_KEY found. Semantic features will be disabled.")
             self.client = None
        else:
            try:
                self.client = genai.Client(api_key=self.api_key)
            except Exception as e:
                print(f"Error initializing GenAI client: {e}")
                self.client = None

    def generate_markdown_metadata(self, table_name: str, columns: List[str], sample_data: List[Dict]) -> str:
        """
        Uses LLM to generate a Markdown business description for a table.
        """
        if not self.client:
             return f"# Table: {table_name}\n\nError: Semantic layer not configured (API Key missing)."

        prompt = f"""
        You are a Data Steward. Analyze the following database table and provide comprehensive semantic metadata in Markdown format.

        Table Name: {table_name}
        Columns: {', '.join(columns)}
        Sample Data: {json.dumps(sample_data, default=str)}

        Please generate a Markdown document with the following structure:

        # Table: {table_name}

        ## Business Description
        [Provide a clear, business-friendly description of what this table represents, its grain, and usage.]

        ## Fields
        | Field Name | Type (Inferred) | Business Meaning |
        | :--- | :--- | :--- |
        | [field_name] | [type] | [Description of the field] |
        ...

        ## Potential Uses
        - [Use Case 1]
        - [Use Case 2]
        """

        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt
            )
            return response.text
        except Exception as e:
            print(f"Error enhancing metadata: {e}")
            return f"# Table: {table_name}\n\nError generating metadata: {str(e)}"
