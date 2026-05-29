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
    log_file = open("debug_output.txt", "w", encoding="utf-8")
    log_file.write("Launching Playwright...\n")
    
    with sync_playwright() as p:
        browser = None
        for chan in ["chrome", "msedge"]:
            browser = try_launch(p, chan)
            if browser:
                break
        
        if not browser:
            log_file.write("Could not launch any browser! Exiting.\n")
            log_file.close()
            sys.exit(1)
            
        context = browser.new_context()
        page = context.new_page()
        
        # Enable console and error logging in page
        page.on("console", lambda msg: log_file.write(f"[CONSOLE] {msg.type}: {msg.text}\n"))
        page.on("pageerror", lambda err: log_file.write(f"[PAGE ERROR] {err}\n"))
        
        url = "http://localhost:3001/auth/sign-in"
        log_file.write(f"Navigating to {url}...\n")
        try:
            page.goto(url)
            page.wait_for_load_state("networkidle")
            
            log_file.write("Filling login form...\n")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            
            log_file.write("Submitting login form...\n")
            page.click("button[type='submit']")
            
            log_file.write("Waiting for initial redirection...\n")
            page.wait_for_timeout(4000)
            log_file.write(f"URL: {page.url}\n")
            
            log_file.write("Navigating directly to http://localhost:3001/dashboard/admin...\n")
            page.goto("http://localhost:3001/dashboard/admin")
            page.wait_for_load_state("networkidle")
            log_file.write(f"URL after navigating to admin: {page.url}\n")
            
            page.screenshot(path="debug_admin_direct.png")
            log_file.write("HTML title on admin: " + page.title() + "\n")
            
            # Dump first 500 chars of body content
            body_text = page.locator("body").inner_text()
            log_file.write(f"BODY TEXT SNIPPET:\n{body_text[:1000]}\n")
            
        except Exception as e:
            log_file.write(f"An error occurred: {str(e)}\n")
        finally:
            browser.close()
            
    log_file.close()
    print("Done. Output written to debug_output.txt")

if __name__ == "__main__":
    main()
