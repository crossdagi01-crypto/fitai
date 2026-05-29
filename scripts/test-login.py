import sys
import os
import time
from playwright.sync_api import sync_playwright

def try_launch(p, channel):
    try:
        print(f"Trying to launch with channel={channel}...")
        return p.chromium.launch(headless=True, channel=channel)
    except Exception as e:
        print(f"Failed to launch with channel={channel}: {e}")
        return None

def main():
    print("Launching Playwright...")
    with sync_playwright() as p:
        browser = None
        # Try chrome first, then msedge
        for chan in ["chrome", "msedge"]:
            browser = try_launch(p, chan)
            if browser:
                break
        
        if not browser:
            print("Could not launch any browser! Exiting.")
            sys.exit(1)
            
        context = browser.new_context()
        page = context.new_page()
        
        url = "http://localhost:3001/auth/sign-in"
        print(f"Navigating to {url}...")
        try:
            page.goto(url)
            page.wait_for_load_state("networkidle")
            
            # Take screenshot of login page
            print("Taking screenshot of login page...")
            page.screenshot(path="login_page.png")
            
            # Fill in the form
            print("Filling login form...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            
            # Click Sign In button
            print("Submitting login form...")
            page.click("button[type='submit']")
            
            # Wait for navigation or load
            print("Waiting for page redirection...")
            page.wait_for_timeout(5000) # Wait 5 seconds for transition and client data load
            page.wait_for_load_state("networkidle")
            
            # Take screenshot of dashboard
            print("Taking screenshot of dashboard...")
            page.screenshot(path="dashboard_page.png")
            print(f"Current URL: {page.url}")
            
        except Exception as e:
            print("An error occurred during automation:", str(e))
            # Take emergency screenshot
            try:
                page.screenshot(path="error_page.png")
                print("Saved error screenshot.")
            except:
                pass
        finally:
            browser.close()

if __name__ == "__main__":
    main()
