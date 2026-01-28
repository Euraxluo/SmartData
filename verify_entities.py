from playwright.sync_api import Page, expect, sync_playwright
import time

def test_entities_tab(page: Page):
    print("Navigating to home...")
    page.goto("http://localhost:3000")

    # Wait for hydration
    time.sleep(2)

    print("Clicking Compliance Check...")
    # Using specific text locator as it might be in a sidebar
    page.get_by_role("button", name="合规检查").click()

    # Wait for view transition
    time.sleep(1)

    print("Clicking Entities Management...")
    page.get_by_role("button", name="实体管理").click()

    # Verify the header exists
    expect(page.get_by_text("注册实体列表")).to_be_visible()

    print("Taking screenshot...")
    page.screenshot(path="/home/jules/verification/entities_tab.png")

if __name__ == "__main__":
    with sync_playwright() as p:
        print("Launching browser...")
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        # Set viewport size to desktop to ensure sidebar is visible
        page.set_viewport_size({"width": 1280, "height": 720})
        try:
            test_entities_tab(page)
            print("Test passed!")
        except Exception as e:
            print(f"Test failed: {e}")
            page.screenshot(path="/home/jules/verification/error.png")
        finally:
            browser.close()
