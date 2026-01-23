from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from backend.datasources.adapter import DataSourceAdapter
from backend.datasources.metadata_store import MetadataStore
from backend.datasources.semantic import SemanticLayer

router = APIRouter()

class TableInfo(BaseModel):
    name: str
    has_metadata: bool
    row_count: int = 0
    column_count: int = 0

class MetadataRequest(BaseModel):
    content: str

@router.get("/datasources/tables", response_model=List[TableInfo])
def list_tables():
    adapter = DataSourceAdapter()
    store = MetadataStore()

    schema = adapter.get_schema()
    meta_status = store.list_metadata_status()

    tables = []
    for table_name, columns in schema.items():
        tables.append(TableInfo(
            name=table_name,
            has_metadata=meta_status.get(table_name, False),
            row_count=adapter.get_table_row_count(table_name),
            column_count=len(columns)
        ))
    return tables

@router.get("/datasources/sample/{table_name}")
def get_sample(table_name: str):
    adapter = DataSourceAdapter()
    try:
        # Fetch up to 10 rows
        data = adapter.get_table_sample(table_name, limit=10)
        return {"data": data}
    except Exception as e:
        return {"data": [], "error": str(e)}

@router.get("/datasources/metadata/{table_name}")
def get_metadata(table_name: str):
    store = MetadataStore()
    content = store.get_metadata(table_name)
    if content:
        return {"content": content}
    else:
        # Return default template if not found? Or 404?
        # Let's return empty or template so frontend knows it's empty
        return {"content": ""}

@router.post("/datasources/metadata/{table_name}")
def save_metadata(table_name: str, request: MetadataRequest):
    store = MetadataStore()
    store.save_metadata(table_name, request.content)
    return {"status": "success"}

@router.post("/datasources/generate/{table_name}")
def generate_metadata(table_name: str):
    adapter = DataSourceAdapter()
    semantic = SemanticLayer()

    schema = adapter.get_schema()
    if table_name not in schema:
        raise HTTPException(status_code=404, detail="Table not found")

    columns = schema[table_name]
    sample = adapter.get_table_sample(table_name)

    markdown = semantic.generate_markdown_metadata(table_name, columns, sample)
    return {"content": markdown}
