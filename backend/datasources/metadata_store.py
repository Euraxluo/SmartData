import sqlite_utils
import os
from datetime import datetime
from typing import Optional

class MetadataStore:
    def __init__(self, db_path: str = "backend/datasources/metadata.db"):
        self.db_path = db_path
        # Ensure path is absolute if needed or relative to run location
        if not os.path.exists(os.path.dirname(self.db_path)):
             # Try relative to this file if default fail
            base = os.path.dirname(os.path.abspath(__file__))
            self.db_path = os.path.join(base, "metadata.db")

        self.db = sqlite_utils.Database(self.db_path)
        self._init_db()

    def _init_db(self):
        if "table_metadata" not in self.db.table_names():
            self.db["table_metadata"].create({
                "table_name": str,
                "markdown_content": str,
                "updated_at": str
            }, pk="table_name")

    def get_metadata(self, table_name: str) -> Optional[str]:
        try:
            row = self.db["table_metadata"].get(table_name)
            return row["markdown_content"]
        except sqlite_utils.db.NotFoundError:
            return None

    def save_metadata(self, table_name: str, content: str):
        self.db["table_metadata"].upsert({
            "table_name": table_name,
            "markdown_content": content,
            "updated_at": datetime.now().isoformat()
        }, pk="table_name")

    def list_metadata_status(self) -> dict:
        """Returns a dict of {table_name: bool} indicating if metadata exists."""
        status = {}
        for row in self.db["table_metadata"].rows:
            status[row["table_name"]] = True
        return status
