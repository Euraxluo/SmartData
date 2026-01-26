import sqlite_utils
import json
from datetime import datetime
from typing import List
from backend.skills.models import Skill, Plan, PlanStep
import os
import uuid

class SkillStore:
    def __init__(self, db_path: str = None):
        if db_path:
            self.db_path = db_path
        else:
            # Use absolute path relative to this file to be safe
            base_dir = os.path.dirname(os.path.abspath(__file__))
            self.db_path = os.path.join(base_dir, "internal_state.db")

        self.db = sqlite_utils.Database(self.db_path)
        self._init_tables()

    def _init_tables(self):
        if "skills" not in self.db.table_names():
            self.db["skills"].create({
                "id": str,
                "name": str,
                "description": str,
                "steps": str, # JSON
                "created_at": str,
                "updated_at": str
            }, pk="id")

        if "plans" not in self.db.table_names():
             self.db["plans"].create({
                "id": str,
                "goal": str,
                "steps": str, # JSON
                "status": str,
                "created_at": str
             }, pk="id")

    def save_skill(self, name: str, description: str, steps: List[PlanStep]) -> Skill:
        skill_id = str(uuid.uuid4())
        now = datetime.now().isoformat()

        skill = Skill(
            id=skill_id,
            name=name,
            description=description,
            steps=steps,
            created_at=datetime.fromisoformat(now),
            updated_at=datetime.fromisoformat(now)
        )

        self.db["skills"].insert({
            "id": skill.id,
            "name": skill.name,
            "description": skill.description,
            "steps": json.dumps([s.model_dump() for s in skill.steps]),
            "created_at": now,
            "updated_at": now
        })
        return skill

    def get_skills(self) -> List[Skill]:
        skills = []
        for row in self.db["skills"].rows:
            skills.append(Skill(
                id=row["id"],
                name=row["name"],
                description=row["description"],
                steps=[PlanStep(**s) for s in json.loads(row["steps"])],
                created_at=datetime.fromisoformat(row["created_at"]),
                updated_at=datetime.fromisoformat(row["updated_at"])
            ))
        return skills

    def update_skill(self, skill_id: str, name: str, description: str, steps: List[PlanStep]) -> bool:
        try:
             self.db["skills"].update(skill_id, {
                 "name": name,
                 "description": description,
                 "steps": json.dumps([s.model_dump() for s in steps]),
                 "updated_at": datetime.now().isoformat()
             })
             return True
        except:
             return False

    def save_plan(self, goal: str, steps: List[PlanStep]) -> Plan:
        plan_id = str(uuid.uuid4())
        now = datetime.now().isoformat()
        plan = Plan(
            id=plan_id,
            goal=goal,
            steps=steps,
            created_at=datetime.fromisoformat(now)
        )
        self.db["plans"].insert({
            "id": plan.id,
            "goal": plan.goal,
            "steps": json.dumps([s.model_dump() for s in plan.steps]),
            "status": plan.status,
            "created_at": now
        })
        return plan
