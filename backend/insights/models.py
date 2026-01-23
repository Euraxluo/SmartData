from pydantic import BaseModel
from typing import Literal

class Insight(BaseModel):
    id: str
    title: str
    content: str
    level: Literal['info', 'warning', 'success']
    date: str
