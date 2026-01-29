from playwright.sync_api import sync_playwright, expect
import time
import os

def test_entity_registry(page):
    # 1. Arrange
    print("Navigating to app...")
    page.goto("http://localhost:3000")

    # Wait for app to load (look for specific text from App.tsx)
    page.wait_for_selector("text=原型演示系统", timeout=20000)

    # 2. Act
    print("Navigating to Compliance view...")
    # Find sidebar link. On desktop it's visible. On mobile it's hidden (drawer).
    # Since headless defaults to 1280x720 usually, sidebar should be visible.
    # Text is "合规检查"
    page.get_by_text("合规检查").first.click()

    # Wait for Compliance View to load
    # Look for the header "合规性检查 (Eunomia)"
    expect(page.get_by_text("合规性检查 (Eunomia)")).to_be_visible()

    print("Switching to Entities tab...")
    # Click "实体注册" tab
    page.get_by_role("button", name="实体注册").click()

    # Verify tab content loaded
    expect(page.get_by_text("注册新实体").first).to_be_visible()

    print("Creating new entity...")
    # Click "注册新实体" button (the one in the header row of the tab view)
    page.get_by_role("button", name="注册新实体").click()

    # Fill form
    # URI input placeholder: "e.g., user:john or doc:report_1"
    page.get_by_placeholder("e.g., user:john or doc:report_1").fill("user:test_playwright")

    # Attributes textarea placeholder: "role=admin\ndepartment=sales"
    # Note: text content match for placeholder might be tricky with newlines.
    # Use selector by label or proximity.
    # Label is "属性 (key=value, 每行一个)"
    # We can use get_by_label if the label is associated, but it's not strictly associated with htmlFor in my code (just adjacent).
    # I'll use locator by placeholder matching.
    page.locator("textarea").fill("role=tester")

    # Submit
    page.get_by_role("button", name="注册", exact=True).click()

    # 3. Assert
    print("Verifying entity in list...")
    # Wait for the card to appear
    expect(page.get_by_text("user:test_playwright")).to_be_visible()
    expect(page.get_by_text("role=tester")).to_be_visible()

    # 4. Screenshot
    print("Taking screenshot...")
    page.screenshot(path="verification/entities_verification.png")
    print("Done.")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            test_entity_registry(page)
        except Exception as e:
            print(f"Test failed: {e}")
            page.screenshot(path="verification/error.png")
            raise e
        finally:
            browser.close()
