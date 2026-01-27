from playwright.sync_api import sync_playwright, expect
import time

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Route the chat endpoint to never respond (indefinite loading)
        def handle_route(route):
            print("Intercepted chat request - holding it...")
            # Doing nothing here keeps the request pending

        page.route("**/chat/completions", handle_route)

        print("Navigating to app...")
        page.goto("http://localhost:3000")

        # Click the chat FAB button
        print("Opening chat...")
        # The FAB has aria-label "打开智能助手"
        page.get_by_label("打开智能助手").click()

        # Wait for chat to open
        expect(page.get_by_text("智能分析助手")).to_be_visible()

        # Type a message
        print("Typing message...")
        input_box = page.get_by_label("输入消息")
        input_box.fill("Hello")

        # Click send
        print("Clicking send...")
        send_button = page.get_by_label("发送消息")
        send_button.click()

        # Now the button should be disabled and have the spinner
        # We need to wait a tiny bit for React to re-render
        time.sleep(1.0)

        # Take screenshot of the input area including the button
        print("Taking screenshot...")

        # Capture the whole widget
        widget = page.locator(".fixed.inset-0.z-50")
        if widget.is_visible():
             widget.screenshot(path="/home/jules/verification/verification.png")
        else:
             print("Widget not visible!")
             page.screenshot(path="/home/jules/verification/verification_full.png")

        print("Screenshot saved.")
        browser.close()

if __name__ == "__main__":
    run()
