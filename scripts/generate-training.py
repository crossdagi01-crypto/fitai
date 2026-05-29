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
        
        # Log console and errors
        page.on("console", lambda msg: print(f"[CONSOLE] {msg.type}: {msg.text}"))
        page.on("pageerror", lambda err: print(f"[PAGE ERROR] {err}"))
        
        url = "http://localhost:3000/auth/sign-in"
        print(f"Navigating to {url}...")
        try:
            page.goto(url)
            page.wait_for_load_state("networkidle")
            
            print("Logging in...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            
            print("Waiting for redirection...")
            page.wait_for_timeout(4000)
            print(f"Current URL: {page.url}")
            
            print("Navigating to http://localhost:3000/dashboard/training...")
            page.goto("http://localhost:3000/dashboard/training")
            page.wait_for_load_state("networkidle")
            
            page.screenshot(path="before_generation.png")
            print("HTML title before generation:", page.title())
            
            body_text = page.locator("body").inner_text()
            if "Generate AI Training Program" in body_text:
                print("Button 'Generate AI Training Program' found. Clicking it...")
                page.click("button:has-text('Generate AI Training Program')")
                
                print("AI generation in progress... waiting up to 25 seconds for transaction and page reload...")
                # AI generation takes 10-20 seconds
                page.wait_for_timeout(25000)
                
                print("Redirection / reload completed. Inspecting updated page...")
                page.screenshot(path="dashboard_training_active.png")
                
                body_after = page.locator("body").inner_text()
                if "No Active Program" in body_after:
                    print("❌ FAILED: Program generation did not succeed or active program is not displayed.")
                else:
                    print("✅ SUCCESS: AI Training program has been generated and is now active!")
            else:
                print("ℹ️ Note: No generation button found. You might already have an active training program.")
                page.screenshot(path="dashboard_training_active.png")
                
        except Exception as e:
            print(f"An error occurred during training generation: {str(e)}")
        finally:
            browser.close()

if __name__ == "__main__":
    main()
