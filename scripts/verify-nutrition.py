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
    print("Launching Playwright for Nutrition Validation...")
    with sync_playwright() as p:
        browser = None
        for chan in ["chrome", "msedge"]:
            browser = try_launch(p, chan)
            if browser:
                break
        
        if not browser:
            print("Could not launch any browser! Exiting.")
            sys.exit(1)
            
        context = browser.new_context(viewport={"width": 1280, "height": 1400})
        page = context.new_page()
        
        errors = []
        logs = []
        page.on("console", lambda msg: logs.append(f"[CONSOLE {msg.type}] {msg.text}"))
        page.on("pageerror", lambda err: errors.append(f"[PAGE ERROR] {err}"))
        
        try:
            # 1. Sign In
            print("Navigating to sign-in page...")
            page.goto("http://localhost:3001/auth/sign-in")
            page.wait_for_load_state("networkidle")
            
            # Fill form
            print("Signing in...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            
            # Wait for redirection
            page.wait_for_timeout(5000)
            print(f"Current URL: {page.url}")
            
            # 2. Navigate to /dashboard/meals
            print("Navigating to http://localhost:3001/dashboard/meals...")
            page.goto("http://localhost:3001/dashboard/meals")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(5000)
            print(f"Meals page URL: {page.url}")
            
            page.screenshot(path="verify_meals_active_plan.png", full_page=True)
            print("Took full-page screenshot verify_meals_active_plan.png")
            
            # Scroll to top to ensure we see the active plan card
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(1000)

            # 3. Meal Prep Guide Sheet Test
            print("Testing Meal Prep Guide Sheet...")
            prep_guide_btn = page.locator("button:has-text('Meal Prep Guide')")
            if prep_guide_btn.is_visible():
                if prep_guide_btn.is_disabled():
                    print("Meal Prep Guide button is disabled. Waiting 10 seconds to see if plan commit finishes...")
                    page.wait_for_timeout(10000)
                    page.reload()
                    page.wait_for_load_state("networkidle")
                    page.wait_for_timeout(3000)
                    prep_guide_btn = page.locator("button:has-text('Meal Prep Guide')")
                
                if not prep_guide_btn.is_disabled():
                    prep_guide_btn.click()
                    print("Clicked 'Meal Prep Guide' button, waiting for sheet to open...")
                    
                    # Wait 4 seconds for drawer transition
                    page.wait_for_timeout(4000)
                    page.screenshot(path="verify_prep_guide_sheet.png")
                    print("Took verify_prep_guide_sheet.png")
                    
                    # Check for guide details inside the opened drawer
                    title_visible = page.locator("text=AI Batch Prep & Portion Guide").is_visible()
                    shopping_list_visible = page.locator("text=Shopping List").is_visible()
                    print(f"Prep Guide Drawer opened with Title visible: {title_visible}, Shopping List visible: {shopping_list_visible}")
                else:
                    print("Meal Prep Guide button is still disabled.")
            else:
                print("Meal Prep Guide button not found!")

        except Exception as e:
            print(f"An exception occurred during verification: {str(e)}")
        finally:
            print("\n--- CONSOLE LOGS ---")
            for log in logs:
                if "error" in log.lower() or "warning" in log.lower() or "failed" in log.lower():
                    print(log)
            
            print("\n--- PAGE ERRORS ---")
            for err in errors:
                print(err)
            browser.close()

if __name__ == "__main__":
    main()
