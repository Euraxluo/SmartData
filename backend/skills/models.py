from pydantic import BaseModel
from typing import List, Dict, Optional, Any
from datetime import datetime

class PlanStep(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    status: str = "pending" # pending, running, completed, failed
    details: Optional[Dict[str, Any]] = None

class Skill(BaseModel):
    id: str
    name: str
    description: str
    steps: List[PlanStep]
    created_at: datetime
    updated_at: datetime

class Plan(BaseModel):
    id: str
    goal: str
    steps: List[PlanStep]
    status: str = "draft"
    created_at: datetime
