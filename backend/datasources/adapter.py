import sqlite_utils
import os
from typing import List, Dict, Any, Optional

class DataSourceAdapter:
    def __init__(self, db_path: str = "backend/datasources/external_data.db"):
        self.db_path = db_path
        # Ensure path is absolute if needed or relative to run location
        if not os.path.exists(self.db_path):
             # Try relative to this file if default fail
            base = os.path.dirname(os.path.abspath(__file__))
            self.db_path = os.path.join(base, "external_data.db")

        self.db = sqlite_utils.Database(self.db_path)

    def get_schema(self) -> Dict[str, List[str]]:
        """Returns all tables and their columns."""
        schema = {}
        for table in self.db.table_names():
            columns = [col.name for col in self.db[table].columns]
            schema[table] = columns
        return schema

    def execute_query(self, sql: str) -> List[Dict[str, Any]]:
        """Executes a READ-ONLY SQL query."""
        if not sql.strip().lower().startswith("select"):
            raise ValueError("Only SELECT queries are allowed.")

        return list(self.db.query(sql))

    def get_table_sample(self, table: str, limit: int = 5) -> List[Dict[str, Any]]:
        return list(self.db[table].rows_where(limit=limit))

    def get_table_row_count(self, table: str) -> int:
        try:
            return self.db[table].count
        except Exception:
            return 0
