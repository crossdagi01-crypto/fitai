import sys
from playwright.sync_api import sync_playwright

def try_launch(p, channel):
    try:
        return p.chromium.launch(headless=True, channel=channel)
    except Exception as e:
        return None

def main():
    with sync_playwright() as p:
        browser = None
        for chan in ["chrome", "msedge"]:
            browser = try_launch(p, chan)
            if browser:
                break
        
        if not browser:
            print("Could not launch browser")
            sys.exit(1)
            
        context = browser.new_context()
        page = context.new_page()
        
        try:
            # Login first
            page.goto("http://localhost:3001/auth/sign-in")
            page.wait_for_load_state("networkidle")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            page.wait_for_timeout(3000)
            
            # Go to session endpoint
            page.goto("http://localhost:3001/api/auth/session")
            page.wait_for_load_state("networkidle")
            print("SESSION JSON:")
            print(page.locator("pre").inner_text())
        except Exception as e:
            print("Error:", e)
        finally:
            browser.close()

if __name__ == "__main__":
    main()
