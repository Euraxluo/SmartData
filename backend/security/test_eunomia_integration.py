import sys
import os
from pathlib import Path

# Fix path
current_file = Path(__file__).resolve()
backend_dir = current_file.parent.parent
if str(backend_dir) not in sys.path:
    sys.path.append(str(backend_dir))

from backend.security.auth import check_permission, add_field_level_policy, get_engine
from eunomia_core.enums import PolicyEffect

def test_integration():
    # Initialize policies
    add_field_level_policy()

    # Test 1: Admin should access anything
    # Note: Our admin policy requires role:admin prefix in URI
    assert check_permission("role:admin", "read", "sales", "profit_margin") == True
    assert check_permission("role:admin", "write", "users") == True

    # Test 2: Analyst accessing sales -> amount (Allowed)
    # The 'analyst_sales' policy has a rule 'allow_sales' which matches table=sales.
    # It also has 'deny_profit' which matches table=sales AND field=profit_margin.
    # Eunomia evaluate_all logic:
    # It checks all policies.
    # In 'analyst_sales', both rules might match?
    # Eunomia's evaluate_policy returns the FIRST match?
    # Let's check evaluate_policy code:
    # for rule in policy.rules: if evaluate_rule(...) return ...
    # So order matters!
    # I put 'deny_profit' BEFORE 'allow_sales'. So it should hit deny first.

    print("Testing Analyst - Sales - Amount...")
    allowed = check_permission("user:analyst", "read", "sales", "amount")
    # 'deny_profit' rule: resource conditions: table=sales AND field=profit_margin.
    # For "amount", field!=profit_margin. So deny_profit rule fails.
    # 'allow_sales' rule: resource conditions: table=sales. Matches.
    # So policy returns ALLOW.
    assert allowed == True

    # Test 3: Analyst accessing sales -> profit_margin (Denied)
    print("Testing Analyst - Sales - Profit Margin...")
    allowed = check_permission("user:analyst", "read", "sales", "profit_margin")
    # 'deny_profit' matches. Returns DENY.
    # evaluate_all sees explicit DENY -> Returns DENY.
    assert allowed == False

    # Test 4: Analyst accessing other table (Denied by default)
    print("Testing Analyst - Users...")
    allowed = check_permission("user:analyst", "read", "users")
    assert allowed == False

    print("Eunomia Integration Tests Passed!")

if __name__ == "__main__":
    test_integration()
