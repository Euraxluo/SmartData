import sqlite_utils
import os
import uuid
from datetime import datetime
from typing import Optional, List
from backend.feedback.models import Feedback

class FeedbackStore:
    def __init__(self, db_path: str = "internal_state.db"):
        # Use absolute path relative to this file
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.db_path = os.path.join(base_dir, db_path)

        self.db = sqlite_utils.Database(self.db_path)
        self._init_tables()

    def _init_tables(self):
        if "feedback" not in self.db.table_names():
            self.db["feedback"].create({
                "id": str,
                "message_id": str,
                "feedback_type": str, # 'like', 'dislike', or null
                "comment": str,
                "created_at": str,
                "updated_at": str
            }, pk="id")
            # Create index on message_id for faster lookups
            self.db["feedback"].create_index(["message_id"])

    def save_feedback(self, message_id: str, feedback_type: Optional[str], comment: Optional[str]) -> Feedback:
        # Check if feedback already exists for this message_id
        existing = list(self.db["feedback"].rows_where("message_id = ?", [message_id]))

        now = datetime.now().isoformat()

        if existing:
            # Update existing
            record = existing[0]
            feedback_id = record["id"]

            # Merge logic: if new values are provided, update them.
            # Note: The frontend sends the full state usually, but let's be robust.

            self.db["feedback"].update(feedback_id, {
                "feedback_type": feedback_type,
                "comment": comment,
                "updated_at": now
            })

            return Feedback(
                id=feedback_id,
                message_id=message_id,
                feedback_type=feedback_type,
                comment=comment,
                created_at=datetime.fromisoformat(record["created_at"]),
                updated_at=datetime.fromisoformat(now)
            )
        else:
            # Create new
            feedback_id = str(uuid.uuid4())

            self.db["feedback"].insert({
                "id": feedback_id,
                "message_id": message_id,
                "feedback_type": feedback_type,
                "comment": comment,
                "created_at": now,
                "updated_at": now
            })

            return Feedback(
                id=feedback_id,
                message_id=message_id,
                feedback_type=feedback_type,
                comment=comment,
                created_at=datetime.fromisoformat(now),
                updated_at=datetime.fromisoformat(now)
            )

    def get_feedback(self, message_id: str) -> Optional[Feedback]:
        rows = list(self.db["feedback"].rows_where("message_id = ?", [message_id]))
        if rows:
            row = rows[0]
            return Feedback(
                id=row["id"],
                message_id=row["message_id"],
                feedback_type=row["feedback_type"],
                comment=row["comment"],
                created_at=datetime.fromisoformat(row["created_at"]),
                updated_at=datetime.fromisoformat(row["updated_at"])
            )
        return None

    def get_all_feedback(self) -> List[Feedback]:
        rows = self.db["feedback"].rows
        # Sort by updated_at desc
        rows = sorted(rows, key=lambda x: x["updated_at"], reverse=True)
        return [
            Feedback(
                id=row["id"],
                message_id=row["message_id"],
                feedback_type=row["feedback_type"],
                comment=row["comment"],
                created_at=datetime.fromisoformat(row["created_at"]),
                updated_at=datetime.fromisoformat(row["updated_at"])
            ) for row in rows
        ]
