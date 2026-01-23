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
        Fetches sample data from the database to provide context for the LLM or Simulation.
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

    def _generate_simulated_insights(self, context: Dict[str, Any]) -> List[Insight]:
        """
        Generates deterministic insights based on data rules when LLM is unavailable.
        """
        insights = []

        # Rule 1: Delay Analysis
        delayed_count = context.get('waybills', {}).get('delayed_count', 0)
        total_waybills = context.get('waybills', {}).get('total', 1)
        delay_rate = (delayed_count / total_waybills) * 100 if total_waybills > 0 else 0

        if delay_rate > 10:
            insights.append(Insight(
                id=str(uuid.uuid4()),
                title=f"High Delay Rate Detected: {delay_rate:.1f}%",
                content=f"Current delay rate is **{delay_rate:.1f}%** ({delayed_count}/{total_waybills} orders). \n\n**Recommendation:** Investigate recent delayed waybills (e.g., WB...) and check regional traffic or facility status.",
                level="warning",
                date=datetime.now().strftime("%H:%M %p")
            ))
        else:
            insights.append(Insight(
                id=str(uuid.uuid4()),
                title="Operational Efficiency Normal",
                content=f"Delay rate is within acceptable limits ({delay_rate:.1f}%). Continue monitoring.",
                level="success",
                date=datetime.now().strftime("%H:%M %p")
            ))

        # Rule 2: Utilization Analysis
        avg_load = context.get('dispatch', {}).get('average_loading_rate', 0)
        if avg_load < 0.8:
             insights.append(Insight(
                id=str(uuid.uuid4()),
                title=f"Low Vehicle Utilization: {(avg_load*100):.1f}%",
                content=f"Average vehicle loading rate is **{(avg_load*100):.1f}%**, which is below the 80% target. \n\n**Recommendation:** Consolidate shipments on Line A and B to improve efficiency.",
                level="info",
                date=datetime.now().strftime("%H:%M %p")
            ))

        return insights

    def get_insights(self) -> List[Insight]:
        """
        Generates insights using LLM based on database data.
        """
        data_context = self._fetch_context_data()

        # Fallback to simulation if no API key
        if not self.client:
             return self._generate_simulated_insights(data_context)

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
            # Fallback if LLM fails (but we have data)
            return self._generate_simulated_insights(data_context)
