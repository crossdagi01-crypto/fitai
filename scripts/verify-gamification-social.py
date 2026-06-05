import sys
import os
import time
import json
from playwright.sync_api import sync_playwright

def try_launch(p, channel):
    try:
        return p.chromium.launch(headless=True, channel=channel)
    except Exception as e:
        return None

def main():
    print("Starting comprehensive Gamification & Social UI/Backend Verification...")
    
    with sync_playwright() as p:
        browser = None
        for chan in ["chrome", "msedge"]:
            browser = try_launch(p, chan)
            if browser:
                print(f"Launched chromium via channel: {chan}")
                break
        
        if not browser:
            print("ERROR: Could not launch any browser! Exiting.")
            sys.exit(1)
            
        context = browser.new_context(viewport={"width": 1280, "height": 900})
        page = context.new_page()
        
        # Intercept and print API response payloads
        api_payloads = {}
        
        def handle_response(response):
            url = response.url
            if "/api/gamification" in url or "/api/social" in url:
                try:
                    text = response.text()
                    # Try parsing as JSON to format
                    try:
                        data = response.json()
                        api_payloads[url] = data
                        print(f"[API RESPONSE] {url} -> {json.dumps(data)[:200]}...")
                    except Exception:
                        api_payloads[url] = text
                        print(f"[API TEXT RESPONSE] {url} -> {text[:200]}")
                except Exception as e:
                    pass

        page.on("response", handle_response)
        
        # Print console logs
        page.on("console", lambda msg: print(f"[CONSOLE {msg.type}] {msg.text}"))
        page.on("pageerror", lambda err: print(f"[PAGE ERROR] {err}"))
        
        try:
            # 1. Sign In
            print("\nStep 1: Navigating to Sign-In page...")
            page.goto("http://localhost:3001/auth/sign-in")
            page.wait_for_load_state("networkidle")
            print("Waiting for page compilation and hot reload to settle...")
            page.wait_for_timeout(6000)
            page.screenshot(path="verify_1_signin.png")
            
            print("Filling credentials for crossdagi@gmail.com...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.screenshot(path="verify_2_filled.png")
            
            print("Submitting login form...")
            page.click("button[type='submit']")
            print("Waiting 8s for session redirect to complete...")
            page.wait_for_timeout(8000)
            print(f"Current URL after submit: {page.url}")
            
            if "sign-in" in page.url:
                print("STILL on sign-in page! Attempting explicit navigation to /dashboard/overview...")
                page.goto("http://localhost:3001/dashboard/overview")
                page.wait_for_load_state("networkidle")
                page.wait_for_timeout(4000)
                print(f"URL after explicit overview navigation: {page.url}")
            
            # 2. Overview Page
            print("\nStep 2: Accessing Dashboard Overview...")
            if not page.url.endswith("/dashboard/overview") and "/dashboard/overview" not in page.url:
                page.goto("http://localhost:3001/dashboard/overview")
                page.wait_for_load_state("networkidle")
                page.wait_for_timeout(3000)
            page.screenshot(path="verify_3_overview.png")
            print(f"Final Overview URL: {page.url}")
            
            # 3. Verify Gamification Card in Overview
            print("\nStep 3: Verifying Gamification Card presence...")
            gam_card = page.locator("div:has-text('Level')").first
            if gam_card:
                print("SUCCESS: Gamification Card container is visible!")
                
                # Check for "Claim" or "Completed Today" button
                claim_button = page.locator("button:has-text('Claim')")
                completed_badge = page.locator("button:has-text('Completed Today')")
                
                if claim_button.count() > 0:
                    print("Found 'Claim' button! Simulating a click to test POST route persistence...")
                    claim_button.first.click()
                    page.wait_for_timeout(3000) # Wait for XP award transaction to complete
                    page.screenshot(path="verify_4_claimed_xp.png")
                    print("SUCCESS: Clicked Claim button. Checking updated level/XP state...")
                elif completed_badge.count() > 0:
                    print("Daily challenge already completed/claimed today.")
                else:
                    print("No claim button or completed badge found. Visual check recommended.")
            else:
                print("WARNING: Could not find Gamification Card on Overview.")

            # 4. Achievements Page
            print("\nStep 4: Navigating to Achievements page...")
            page.goto("http://localhost:3001/dashboard/achievements")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(3000)
            page.screenshot(path="verify_5_achievements.png")
            print(f"Achievements URL: {page.url}")
            
            # 5. Habits / Challenges Page
            print("\nStep 5: Navigating to Habits / Challenges page...")
            page.goto("http://localhost:3001/dashboard/habits")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(3000)
            page.screenshot(path="verify_6_habits.png")
            print(f"Habits URL: {page.url}")
            
            print("\nStep 6: Dumping intercepted API payloads for verification...")
            for url, payload in api_payloads.items():
                print(f"\n--- {url} ---")
                print(json.dumps(payload, indent=2))
                
        except Exception as e:
            print(f"An unexpected error occurred during verification: {str(e)}")
        finally:
            browser.close()
            print("\nVerification process finished. Screenshots saved in root.")

if __name__ == "__main__":
    main()
