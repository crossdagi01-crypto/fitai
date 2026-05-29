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
            print("Could not launch any browser! Exiting.")
            sys.exit(1)
            
        context = browser.new_context()
        page = context.new_page()
        
        url = "http://localhost:51448/"
        print(f"Navigating to {url}...")
        try:
            page.goto(url)
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(2000) # wait a bit for any dynamic content
            
            print(f"URL: {page.url}")
            page.screenshot(path="active_screen.png")
            print("Screenshot saved to active_screen.png")
            
            body_text = page.locator("body").inner_text()
            with open("active_body.txt", "w", encoding="utf-8") as f:
                f.write(f"URL: {page.url}\nTITLE: {page.title()}\n\nBODY TEXT:\n{body_text}\n")
            print("Body text saved to active_body.txt")
            
        except Exception as e:
            print(f"An error occurred: {str(e)}")
        finally:
            browser.close()

if __name__ == "__main__":
    main()
