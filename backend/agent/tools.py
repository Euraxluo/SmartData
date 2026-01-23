from fastmcp import FastMCP
from backend.datasources.adapter import DataSourceAdapter
from backend.datasources.semantic import SemanticLayer
from backend.datasources.metadata_store import MetadataStore
from backend.skills.store import SkillStore
from backend.security.auth import check_permission
import json

# Initialize Tools
data_adapter = DataSourceAdapter()
semantic_layer = SemanticLayer()
skill_store = SkillStore()
metadata_store = MetadataStore()

# Create MCP Server
mcp = FastMCP("AgentTools")

@mcp.tool
def list_tables() -> list[str]:
    """Lists all available tables in the data warehouse."""
    # Simple check: does user have any access?
    # For now, we return all tables, filtering happens at query time or detailed schema view.
    return list(data_adapter.get_schema().keys())

@mcp.tool
def get_table_schema(table_name: str, principal: str = "user:analyst") -> dict:
    """Returns schema for a table if allowed, including business metadata if available."""
    if not check_permission(principal, "read", table_name):
        return {"error": "Permission denied"}

    # Filter fields based on permission
    schema = data_adapter.get_schema()
    if table_name not in schema:
         return {"error": "Table not found"}

    all_fields = schema[table_name]
    allowed_fields = []
    for field in all_fields:
        if check_permission(principal, "read", table_name, field):
             allowed_fields.append(field)

    # Fetch metadata
    metadata = metadata_store.get_metadata(table_name)

    return {
        "table": table_name,
        "fields": allowed_fields,
        "business_documentation": metadata
    }

@mcp.tool
def query_data(sql: str, principal: str = "user:analyst") -> str:
    """Executes a SQL query. Requires permission check on tables/fields used."""
    # 1. Parse SQL to extract table/fields (Naive parsing for prototype)
    # Real impl needs sqlglot or similar.
    # For now, we trust the principal check done via 'get_table_schema' or we blindly check table access.

    # Basic security check:
    sql_lower = sql.lower()
    if "drop" in sql_lower or "delete" in sql_lower or "update" in sql_lower:
        return "Error: Only SELECT queries allowed."

    # TODO: Advanced SQL parsing to verify field-level access within the query.
    # For prototype, we rely on the agent to check schema first.

    try:
        results = data_adapter.execute_query(sql)
        return json.dumps(results, default=str)
    except Exception as e:
        return f"Query Error: {str(e)}"

@mcp.tool
def enrich_metadata(table_name: str) -> str:
    """Retrieves or generates (using AI) business descriptions for a table."""
    # Check if exists first
    existing = metadata_store.get_metadata(table_name)
    if existing:
        return existing

    schema = data_adapter.get_schema()
    if table_name not in schema:
        return "Table not found"

    sample = data_adapter.get_table_sample(table_name)
    # Generate Markdown using Semantic Layer
    meta_markdown = semantic_layer.generate_markdown_metadata(table_name, schema[table_name], sample)

    # Save for persistence
    metadata_store.save_metadata(table_name, meta_markdown)

    return meta_markdown

@mcp.tool
def save_skill(name: str, description: str, steps_json: str) -> str:
    """Saves a successful plan as a reusable skill."""
    try:
        steps_data = json.loads(steps_json)
        # Convert dicts to PlanStep objects (would need import)
        # For simplicity in tool, assume store handles it or we parse here
        from backend.skills.models import PlanStep
        steps = [PlanStep(**s) for s in steps_data]
        skill = skill_store.save_skill(name, description, steps)
        return f"Skill saved with ID: {skill.id}"
    except Exception as e:
        return f"Error saving skill: {str(e)}"
