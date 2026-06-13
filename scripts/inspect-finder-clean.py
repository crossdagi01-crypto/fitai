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
            page.goto(url)
            page.wait_for_timeout(2000)
            
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            
            page.wait_for_url("**/dashboard/**", timeout=60000)
            
            # Navigate to finder
            page.goto("http://localhost:3001/dashboard/finder")
            
            # Wait for some time to compile and load map
            page.wait_for_timeout(10000)
            
            # Capture console logs to file
            with open("finder_console_logs.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(console_logs))
            print("Successfully saved console logs!")
            
        except Exception as e:
            print(f"Automation failed: {e}")
            with open("finder_console_logs.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(console_logs))
                f.write(f"\nAutomation exception: {str(e)}")
        finally:
            browser.close()

if __name__ == "__main__":
    main()
