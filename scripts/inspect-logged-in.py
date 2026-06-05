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
            
        context = browser.new_context(viewport={"width": 375, "height": 812}, is_mobile=True)
        page = context.new_page()
        
        console_logs = []
        page.on("console", lambda msg: console_logs.append(f"[{msg.type.upper()}] {msg.text}"))
        page.on("pageerror", lambda err: console_logs.append(f"[PAGE_ERROR] {err.message}\n{err.stack}"))

        try:
            url = "http://localhost:3001/auth/sign-in"
            print(f"Navigating to {url}...")
            page.goto(url)
            page.wait_for_timeout(2000)
            
            print("Logging in...")
            page.fill("input[type='email']", "crossdagi@gmail.com")
            page.fill("input[type='password']", "Dagi1431")
            page.click("button[type='submit']")
            
            # Wait for auto-redirection
            print("Waiting for automatic redirection to dashboard...")
            page.wait_for_url("**/dashboard/**", timeout=15000)
            
            print(f"Logged in successfully. Current URL: {page.url}")
            page.wait_for_timeout(3000)
            page.screenshot(path="dashboard_inspect_direct.png")
            print("Screenshot saved to dashboard_inspect_direct.png")
            
            # Now navigate to overview to see the overview page specifically
            print("Navigating to dashboard/overview...")
            page.goto("http://localhost:3001/dashboard/overview")
            page.wait_for_timeout(5000)
            print(f"Current URL: {page.url}")
            page.screenshot(path="overview_admin.png")
            print("Screenshot saved to overview_admin.png")

            # Click the client-facing view tab "Fitness Profile"
            print("Clicking 'Fitness Profile' tab...")
            page.click("text=Fitness Profile")
            page.wait_for_timeout(4000)
            page.screenshot(path="overview_client.png")
            print("Screenshot saved to overview_client.png")
            
            # Print page body text/content
            text = page.locator("body").inner_text()
            with open("body_text.txt", "w", encoding="utf-8") as f:
                f.write(text)
            print("Body text saved to body_text.txt")

            # Check styles of page container / motion.div
            print("Evaluating styles...")
            styles_info = page.evaluate("""() => {
                const results = [];
                // Check all divs inside main
                const main = document.querySelector('main');
                if (main) {
                    results.push(`main style: display=${window.getComputedStyle(main).display}, opacity=${window.getComputedStyle(main).opacity}, height=${window.getComputedStyle(main).height}`);
                    const mainDivs = main.querySelectorAll(':scope > div');
                    mainDivs.forEach((div, idx) => {
                        results.push(`main > div[${idx}] style: display=${window.getComputedStyle(div).display}, opacity=${window.getComputedStyle(div).opacity}, height=${window.getComputedStyle(div).height}, classes="${div.className}"`);
                    });
                } else {
                    results.push('No main element found');
                }
                return results;
            }""")
            for info in styles_info:
                print(info)
            with open("styles_info.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(styles_info))
            
            html = page.locator("body").inner_html()
            with open("body_html.txt", "w", encoding="utf-8") as f:
                f.write(html)
            print("Body HTML saved to body_html.txt")

            print("Console logs collected:")
            for log in console_logs:
                # safe print
                try:
                    print(log)
                except Exception:
                    pass
                
            with open("console_logs_direct.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(console_logs))
                
        except Exception as e:
            print(f"Automation failed: {e}")
            try:
                print(f"URL at failure: {page.url}")
                page.screenshot(path="failed_inspect.png")
                print("Failed screenshot saved to failed_inspect.png")
            except Exception as se:
                print(f"Could not take error screenshot: {se}")
            
            print("Console logs collected during failure:")
            for log in console_logs:
                try:
                    print(log)
                except Exception:
                    pass
            with open("console_logs_direct.txt", "w", encoding="utf-8") as f:
                f.write("\n".join(console_logs))
        finally:
            browser.close()

if __name__ == "__main__":
    main()
