import sys
import os
import time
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
            print("Could not launch any browser! Exiting.")
            sys.exit(1)
            
        context = browser.new_context()
        page = context.new_page()
        
        # Log console messages and errors
        page.on("console", lambda msg: print(f"[CONSOLE] {msg.type}: {msg.text}"))
        page.on("pageerror", lambda err: print(f"[PAGE ERROR] {err}"))
        
        url = "http://localhost:3000/auth/sign-in"
        print(f"Navigating to {url}...")
        try:
            page.goto(url)
            page.wait_for_load_state("networkidle")
            
            print("Filling login form...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            
            print("Submitting login form...")
            page.click("button[type='submit']")
            
            print("Waiting for redirection...")
            # We wait up to 8 seconds for the dashboard overview page to compile and render
            page.wait_for_timeout(8000)
            print(f"Current URL: {page.url}")
            
            page.screenshot(path="dashboard_success.png")
            print("Page Title: " + page.title())
            
            # Check if there are Turbopack errors or page crashes in the text
            body_text = page.locator("body").inner_text()
            if "Turbopack" in body_text:
                print("❌ FAILED: Turbopack error is still visible on the page!")
            else:
                print("✅ SUCCESS: No Turbopack error detected on the page!")
                
        except Exception as e:
            print(f"An error occurred during verification: {str(e)}")
        finally:
            browser.close()

if __name__ == "__main__":
    main()
