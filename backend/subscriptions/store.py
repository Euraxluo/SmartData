import sqlite_utils
import os
import uuid
from datetime import datetime
from typing import Optional, List
from backend.subscriptions.models import Subscription

class SubscriptionStore:
    def __init__(self, db_path: str = "internal_state.db"):
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.db_path = os.path.join(base_dir, db_path)
        self.db = sqlite_utils.Database(self.db_path)
        self._init_tables()

    def _init_tables(self):
        # Create table if not exists
        if "subscriptions" not in self.db.table_names():
            self.db["subscriptions"].create({
                "id": str,
                "title": str,
                "frequency": str,
                "channel": str,
                "created_at": str,
                "updated_at": str
            }, pk="id")

        # Seed default data if empty (Demo Mode)
        if self.db["subscriptions"].count == 0:
            now = datetime.now().isoformat()
            demo_subs = [
                {
                    "id": str(uuid.uuid4()),
                    "title": "Daily Operational Report",
                    "frequency": "daily",
                    "channel": "email",
                    "created_at": now,
                    "updated_at": now
                },
                {
                    "id": str(uuid.uuid4()),
                    "title": "High Delay Alerts (>10%)",
                    "frequency": "realtime",
                    "channel": "sms",
                    "created_at": now,
                    "updated_at": now
                }
            ]
            self.db["subscriptions"].insert_all(demo_subs)

    def create_subscription(self, title: str, frequency: str, channel: Optional[str] = None) -> Subscription:
        now = datetime.now().isoformat()
        sub_id = str(uuid.uuid4())

        self.db["subscriptions"].insert({
            "id": sub_id,
            "title": title,
            "frequency": frequency,
            "channel": channel,
            "created_at": now,
            "updated_at": now
        })

        return Subscription(
            id=sub_id,
            title=title,
            frequency=frequency,
            channel=channel,
            created_at=datetime.fromisoformat(now),
            updated_at=datetime.fromisoformat(now)
        )

    def get_all_subscriptions(self) -> List[Subscription]:
        rows = self.db["subscriptions"].rows
        return [
            Subscription(
                id=row["id"],
                title=row["title"],
                frequency=row["frequency"],
                channel=row.get("channel"),
                created_at=datetime.fromisoformat(row["created_at"]),
                updated_at=datetime.fromisoformat(row["updated_at"])
            ) for row in rows
        ]

    def delete_subscription(self, subscription_id: str) -> bool:
        try:
            self.db["subscriptions"].delete(subscription_id)
            return True
        except Exception:
            return False
