from fastapi import APIRouter, HTTPException
from typing import List
from backend.skills.models import Skill, Plan, PlanStep
from backend.skills.store import SkillStore
from pydantic import BaseModel

router = APIRouter()

class CreateSkillRequest(BaseModel):
    name: str
    description: str
    steps: List[PlanStep]

class UpdateSkillRequest(BaseModel):
    name: str
    description: str
    steps: List[PlanStep]

@router.get("/skills", response_model=List[Skill])
def get_skills():
    store = SkillStore()
    return store.get_skills()

@router.post("/skills", response_model=Skill)
def create_skill(request: CreateSkillRequest):
    store = SkillStore()
    return store.save_skill(request.name, request.description, request.steps)

@router.put("/skills/{skill_id}", response_model=bool)
def update_skill(skill_id: str, request: UpdateSkillRequest):
    store = SkillStore()
    result = store.update_skill(skill_id, request.name, request.description, request.steps)
    if not result:
        raise HTTPException(status_code=404, detail="Skill not found")
    return result

@router.delete("/skills/{skill_id}")
def delete_skill(skill_id: str):
    store = SkillStore()
    try:
        store.db["skills"].delete(skill_id)
        return {"status": "success"}
    except:
        raise HTTPException(status_code=404, detail="Skill not found")
