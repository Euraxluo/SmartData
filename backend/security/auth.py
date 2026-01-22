import sys
import os
from pathlib import Path

# Ensure 'backend' directory is in sys.path so 'eunomia' and 'eunomia_core' can be imported
current_file = Path(__file__).resolve()
backend_dir = current_file.parent.parent
if str(backend_dir) not in sys.path:
    sys.path.append(str(backend_dir))

from eunomia.engine.engine import PolicyEngine
from eunomia_core.schemas import CheckRequest, PrincipalCheck, ResourceCheck, Policy, Rule, Condition
from eunomia_core.enums import PolicyEffect, ConditionOperator, EntityType

_engine = None

def get_engine():
    global _engine
    if _engine is None:
        # You might want to override settings here if needed
        # from eunomia.config import settings
        # settings.ENGINE_SQL_DATABASE_URL = "sqlite:///./security.db"
        _engine = PolicyEngine()
    return _engine

def check_permission(principal: str, action: str, table: str, field: str = None) -> bool:
    """
    Checks if principal has access to a specific table and optional field.
    """
    engine = get_engine()

    attributes = {"table": table}
    if field:
        attributes["field"] = field

    request = CheckRequest(
        principal=PrincipalCheck(
            uri=principal if ":" in principal else f"user:{principal}",
            type=EntityType.principal
        ),
        action=action,
        resource=ResourceCheck(
            attributes=attributes,
            type=EntityType.resource
        )
    )

    result = engine.evaluate_all(request)
    return result.allowed

def add_field_level_policy():
    """
    Adds a demo policy:
    - Allow 'admin' to access everything.
    - Allow 'analyst' to access 'sales' table.
    - DENY 'analyst' to access 'sales' table IF field is 'profit_margin'.
    """
    engine = get_engine()

    # Policy 1: Admin Allow All
    p_admin = Policy(
        name="admin_allow_all",
        default_effect=PolicyEffect.ALLOW,
        rules=[
            Rule(
                name="admin_rule",
                effect=PolicyEffect.ALLOW,
                # Eunomia evaluation: "if request.action not in rule.actions: return False"
                # So we need to put the specific action or implement wildcard in Eunomia.
                actions=["read", "query", "write"],
                principal_conditions=[
                    Condition(path="uri", operator=ConditionOperator.STARTS_WITH, value="role:admin")
                ]
            )
        ]
    )

    # Policy 2: Analyst Sales Access
    p_analyst = Policy(
        name="analyst_sales",
        default_effect=PolicyEffect.DENY,
        rules=[
            # Deny profit_margin
            Rule(
                name="deny_profit",
                effect=PolicyEffect.DENY,
                actions=["read", "query"],
                principal_conditions=[
                    Condition(path="uri", operator=ConditionOperator.EQUALS, value="user:analyst")
                ],
                resource_conditions=[
                    Condition(path="attributes.table", operator=ConditionOperator.EQUALS, value="sales"),
                    Condition(path="attributes.field", operator=ConditionOperator.EQUALS, value="profit_margin")
                ]
            ),
            # Allow sales table (general)
            Rule(
                name="allow_sales",
                effect=PolicyEffect.ALLOW,
                actions=["read", "query"],
                principal_conditions=[
                    Condition(path="uri", operator=ConditionOperator.EQUALS, value="user:analyst")
                ],
                resource_conditions=[
                    Condition(path="attributes.table", operator=ConditionOperator.EQUALS, value="sales")
                ]
            )
        ]
    )

    # We need to handle uniqueness/updates.
    # Eunomia engine.add_policy persists.
    if not engine.get_policy("admin_allow_all"):
        engine.add_policy(p_admin)
    if not engine.get_policy("analyst_sales"):
        engine.add_policy(p_analyst)
