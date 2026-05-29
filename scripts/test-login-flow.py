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
        
        errors = []
        logs = []
        page.on("console", lambda msg: logs.append(f"[CONSOLE {msg.type}] {msg.text}"))
        page.on("pageerror", lambda err: errors.append(f"[PAGE ERROR] {err}"))
        
        try:
            # 1. Home Page
            print("1. Navigating to http://localhost:3001/...")
            page.goto("http://localhost:3001/")
            page.wait_for_load_state("networkidle")
            page.screenshot(path="step1_home.png")
            print(f"Home URL: {page.url}")
            
            # 2. Sign In Page
            print("2. Navigating to http://localhost:3001/auth/sign-in...")
            page.goto("http://localhost:3001/auth/sign-in")
            page.wait_for_load_state("networkidle")
            page.screenshot(path="step2_signin.png")
            print(f"Sign-in URL: {page.url}")
            
            # Fill form
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.screenshot(path="step3_filled.png")
            
            # Submit
            print("3. Submitting sign-in form...")
            page.click("button[type='submit']")
            
            # Wait for 5 seconds to let auth session establish and redirect
            page.wait_for_timeout(5000)
            print(f"URL after form submission: {page.url}")
            page.screenshot(path="step4_after_submit.png")
            
            # If not redirected, let's navigate to dashboard/overview
            print("4. Navigating to http://localhost:3001/dashboard/overview...")
            page.goto("http://localhost:3001/dashboard/overview")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(2000)
            print(f"Overview URL: {page.url}")
            page.screenshot(path="step5_overview.png")
            
            # Try to navigate to admin
            print("5. Navigating to http://localhost:3001/dashboard/admin...")
            page.goto("http://localhost:3001/dashboard/admin")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(2000)
            print(f"Admin URL: {page.url}")
            page.screenshot(path="step6_admin.png")
            
        except Exception as e:
            print(f"An exception occurred: {str(e)}")
        finally:
            # Print logs and errors
            print("\n--- CONSOLE LOGS ---")
            for log in logs:
                print(log)
            
            print("\n--- PAGE ERRORS ---")
            for err in errors:
                print(err)
            browser.close()

if __name__ == "__main__":
    main()
