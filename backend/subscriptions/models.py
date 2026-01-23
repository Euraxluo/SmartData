from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class SubscriptionCreateRequest(BaseModel):
    title: str
    frequency: str
    channel: Optional[str] = "系统推送"

class Subscription(BaseModel):
    id: str
    title: str
    frequency: str
    channel: Optional[str]
    created_at: datetime
    updated_at: datetime
