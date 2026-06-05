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
            
        context = browser.new_context()
        page = context.new_page()
        
        console_logs = []
        page.on("console", lambda msg: console_logs.append(f"[{msg.type.upper()}] {msg.text}"))
        page.on("pageerror", lambda err: console_logs.append(f"[PAGE_ERROR] {err.message}\n{err.stack}"))

        try:
            url = "http://localhost:3001/auth/sign-in"
            print(f"Navigating to {url}...")
            page.goto(url)
            page.wait_for_load_state("networkidle")
            
            print("Logging in...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            
            print("Waiting for dashboard redirect...")
            page.wait_for_timeout(5000)
            page.wait_for_load_state("networkidle")
            
            print(f"Current URL: {page.url}")
            page.screenshot(path="dashboard_inspect.png")
            print("Screenshot saved to dashboard_inspect.png")
            
            print("Console logs collected:")
            for log in console_logs:
                print(log)
                
            with open("console_logs.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(console_logs))
                
        except Exception as e:
            print(f"Automation failed: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    main()
