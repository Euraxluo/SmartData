from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class FeedbackRequest(BaseModel):
    message_id: str
    feedback_type: Optional[str] = None # 'like' or 'dislike' or None
    comment: Optional[str] = None

class Feedback(BaseModel):
    id: str
    message_id: str
    feedback_type: Optional[str]
    comment: Optional[str]
    created_at: datetime
    updated_at: datetime
