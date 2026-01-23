from fastapi import APIRouter
from typing import List
from backend.insights.models import Insight
from backend.insights.service import InsightService

router = APIRouter()

@router.get("/insights", response_model=List[Insight])
def get_insights():
    service = InsightService()
    return service.get_insights()
