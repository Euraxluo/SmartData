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

class MetadataRequest(BaseModel):
    content: str

@router.get("/datasources/tables", response_model=List[TableInfo])
def list_tables():
    adapter = DataSourceAdapter()
    store = MetadataStore()

    schema = adapter.get_schema()
    meta_status = store.list_metadata_status()

    tables = []
    for table_name in schema.keys():
        tables.append(TableInfo(
            name=table_name,
            has_metadata=meta_status.get(table_name, False)
        ))
    return tables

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
