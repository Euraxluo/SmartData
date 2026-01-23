import json
import uuid
import os
from datetime import datetime
from typing import List, Dict, Any
from google import genai
from backend.datasources.adapter import DataSourceAdapter
from backend.insights.models import Insight

class InsightService:
    def __init__(self):
        self.adapter = DataSourceAdapter()
        self.api_key = os.environ.get("GEMINI_API_KEY")
        if self.api_key:
            self.client = genai.Client(api_key=self.api_key)
        else:
            self.client = None
            print("Warning: GEMINI_API_KEY not found. LLM features disabled.")

    def _fetch_context_data(self) -> Dict[str, Any]:
        """
        Fetches sample data from the database to provide context for the LLM.
        """
        context = {}
        try:
            # Get Waybill stats
            delayed = self.adapter.execute_query("SELECT COUNT(*) as c FROM T_WAYBILL_DETAIL_H WHERE status='Delayed'")
            total_waybills = self.adapter.execute_query("SELECT COUNT(*) as c FROM T_WAYBILL_DETAIL_H")

            # Get Dispatch stats
            avg_load = self.adapter.execute_query("SELECT AVG(loading_rate) as avg_rate FROM T_TMS_DISPATCH_ORDER")

            # Get Samples
            recent_delays = self.adapter.execute_query("SELECT * FROM T_WAYBILL_DETAIL_H WHERE status='Delayed' LIMIT 3")
            low_load_routes = self.adapter.execute_query("SELECT * FROM T_TMS_DISPATCH_ORDER WHERE loading_rate < 0.7 LIMIT 3")

            context = {
                "waybills": {
                    "total": total_waybills[0]['c'] if total_waybills else 0,
                    "delayed_count": delayed[0]['c'] if delayed else 0,
                    "recent_delays": recent_delays
                },
                "dispatch": {
                    "average_loading_rate": avg_load[0]['avg_rate'] if avg_load else 0,
                    "low_utilization_routes": low_load_routes
                },
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            print(f"Error fetching context data: {e}")

        return context

    def get_insights(self) -> List[Insight]:
        """
        Generates insights using LLM based on database data.
        """

        # Immediate fallback if no API key
        if not self.client:
             return [
                Insight(
                    id=str(uuid.uuid4()),
                    title="数据分析服务暂时不可用",
                    content="无法连接到 AI 智能分析服务，请检查 API 配置。(Missing GEMINI_API_KEY)",
                    level="warning",
                    date=datetime.now().strftime("%H:%M %p")
                )
            ]

        data_context = self._fetch_context_data()

        prompt = f"""
        You are an intelligent operational assistant for a logistics company.
        Analyze the following operational data and generate 3-5 key insights.

        Current Data Context:
        {json.dumps(data_context, default=str)}

        Requirements:
        1. Identify anomalies (e.g., high delays, low loading rates).
        2. Highlight successes if metrics are good.
        3. Provide actionable advice for each insight.
        4. Format the output as a JSON list of objects.

        Output JSON Format:
        [
            {{
                "title": "Short Title",
                "content": "Markdown content with details and advice",
                "level": "info|warning|success"
            }}
        ]
        """

        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt,
                config={
                    'response_mime_type': 'application/json'
                }
            )

            insights_data = json.loads(response.text)

            insights = []
            for item in insights_data:
                insights.append(Insight(
                    id=str(uuid.uuid4()),
                    title=item['title'],
                    content=item['content'],
                    level=item['level'],
                    date=datetime.now().strftime("%H:%M %p")
                ))

            return insights

        except Exception as e:
            print(f"Error generating insights via LLM: {e}")
            # Fallback if LLM fails
            return [
                Insight(
                    id=str(uuid.uuid4()),
                    title="数据分析服务暂时不可用",
                    content="无法连接到 AI 智能分析服务，请检查网络或 API 配置。",
                    level="warning",
                    date=datetime.now().strftime("%H:%M %p")
                )
            ]
