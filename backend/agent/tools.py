from fastmcp import FastMCP
from backend.agent.logic import (
    logic_list_tables,
    logic_get_table_schema,
    logic_query_data,
    logic_enrich_metadata,
    logic_save_skill
)

# Create MCP Server
mcp = FastMCP("AgentTools")

@mcp.tool
def list_tables() -> list[str]:
    """Lists all available tables in the data warehouse."""
    return logic_list_tables()

@mcp.tool
def get_table_schema(table_name: str, principal: str = "user:analyst") -> dict:
    """Returns schema for a table if allowed."""
    return logic_get_table_schema(table_name, principal)

@mcp.tool
def query_data(sql: str, principal: str = "user:analyst") -> str:
    """Executes a SQL query. Requires permission check on tables/fields used."""
    return logic_query_data(sql, principal)

@mcp.tool
def enrich_metadata(table_name: str) -> str:
    """Uses AI to generate business descriptions for a table."""
    return logic_enrich_metadata(table_name)

@mcp.tool
def save_skill(name: str, description: str, steps_json: str) -> str:
    """Saves a successful plan as a reusable skill."""
    return logic_save_skill(name, description, steps_json)
