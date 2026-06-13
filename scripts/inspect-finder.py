import sys
import os
from playwright.sync_api import sync_playwright

def try_launch(p, channel):
    try:
        return p.chromium.launch(headless=True, channel=channel)
    except Exception as e:
        return None

def main():
    print("Launching Playwright...")
    with sync_playwright() as p:
        browser = None
        for chan in ["chrome", "msedge"]:
            browser = try_launch(p, chan)
            if browser:
                break
        
        if not browser:
            print("Could not launch any browser!")
            sys.exit(1)
            
        context = browser.new_context(viewport={"width": 1280, "height": 800})
        page = context.new_page()
        
        console_logs = []
        page.on("console", lambda msg: console_logs.append(f"[{msg.type.upper()}] {msg.text}"))
        page.on("pageerror", lambda err: console_logs.append(f"[PAGE_ERROR] {err.message}\n{err.stack}"))

        try:
            url = "http://localhost:3001/auth/sign-in"
            print(f"Navigating to {url}...")
            page.goto(url)
            page.wait_for_timeout(2000)
            
            print("Logging in...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            
            print("Waiting for automatic redirection to dashboard...")
            page.wait_for_url("**/dashboard/**", timeout=60000)
            print(f"Logged in successfully. Current URL: {page.url}")
            
            # Now navigate to finder page
            print("Navigating to http://localhost:3001/dashboard/finder...")
            page.goto("http://localhost:3001/dashboard/finder")
            
            # Wait for some time to compile and load map
            page.wait_for_timeout(8000)
            print(f"Current URL: {page.url}")
            
            # Take screenshot
            screenshot_path = "finder_page.png"
            page.screenshot(path=screenshot_path)
            print(f"Screenshot saved to {screenshot_path}")
            
            # Check for error message or map elements
            body_text = page.locator("body").inner_text()
            print("\nPage body text snippet:")
            print(body_text[:500])
            
            # Write console logs
            with open("finder_console_logs.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(console_logs))
            print("Console logs saved to finder_console_logs.txt")
            
        except Exception as e:
            print(f"Automation failed: {e}")
            try:
                print(f"URL at failure: {page.url}")
                page.screenshot(path="failed_finder.png")
                print("Failed screenshot saved to failed_finder.png")
            except Exception as se:
                print(f"Could not take error screenshot: {se}")
        finally:
            browser.close()

if __name__ == "__main__":
    main()
