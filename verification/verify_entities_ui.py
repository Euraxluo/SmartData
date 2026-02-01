import time
from playwright.sync_api import sync_playwright, expect

def run_test():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        print("Navigating to home...")
        page.goto("http://localhost:5173")

        # Navigate to Compliance View
        print("Clicking Compliance menu...")
        # Use a more specific selector if possible, or text.
        # Sidebar might be hidden on mobile, but default view is desktop-like in headless?
        # Default viewport is 1280x720 usually, so sidebar is visible.
        page.get_by_role("button", name="合规检查").click()

        # Verify we are in Compliance View
        expect(page.get_by_text("Eunomia 策略引擎已连接")).to_be_visible()

        # Switch to Entities Tab
        print("Switching to Entities tab...")
        page.get_by_role("button", name="实体管理").click()

        # Verify empty state or list
        expect(page.get_by_text("已注册实体")).to_be_visible()

        # Open Create Form
        print("Opening create form...")
        page.get_by_role("button", name="注册新实体").click()

        # Fill Form
        print("Filling form...")
        # Placeholder or label?
        # Labels are "URI (Unique Identifier)", "类型 (Type)", "属性 (Attributes)"
        page.get_by_placeholder("e.g., user:alice or doc:report_1").fill("user:test_verification")
        page.get_by_placeholder("key=value (one per line)\nrole=manager\nlevel=5").fill("role=tester\ndept=qa")

        # Submit
        print("Submitting...")
        page.get_by_role("button", name="注册", exact=True).click()

        # Verify it appears
        print("Verifying list...")
        expect(page.get_by_text("user:test_verification")).to_be_visible()
        expect(page.get_by_text("role=tester")).to_be_visible()
        expect(page.get_by_text("dept=qa")).to_be_visible()

        # Take screenshot
        print("Taking screenshot...")
        page.screenshot(path="verification/entity_registry.png")

        # Delete
        print("Deleting...")
        # We need to click the delete button for this specific item.
        # Since it's the only one we added (or maybe others exist), we can look for the row.
        # But for simplicity, let's find the delete button in the same container as the text.
        # Locating the trash icon button nearby.

        # Handle confirm dialog
        page.on("dialog", lambda dialog: dialog.accept())

        # Click delete button inside the card containing "user:test_verification"
        card = page.locator("div", has_text="user:test_verification").first
        # Find the button with Trash2 icon (which might be hard to select by icon).
        # It has title "删除实体".
        card.get_by_title("删除实体").click()

        # Verify deletion
        print("Verifying deletion...")
        expect(page.get_by_text("user:test_verification")).not_to_be_visible()

        print("Test passed!")
        browser.close()

if __name__ == "__main__":
    run_test()
