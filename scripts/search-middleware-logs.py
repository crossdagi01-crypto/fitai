import json

with open(r'C:\Users\Cross\.gemini\antigravity-ide\brain\c5302a8a-14f5-4181-a7a9-66208d9e10fa\.system_generated\logs\transcript.jsonl', 'r', encoding='utf-8', errors='ignore') as f:
    for line in f:
        try:
            data = json.loads(line)
            content = data.get('content', '')
            tool_calls = data.get('tool_calls', [])
            idx = data.get('step_index')
            if 'middleware.ts.bak' in content or 'middleware.ts.bak' in str(tool_calls) or 'middleware' in content or 'middleware' in str(tool_calls):
                # Only print steps where the file is renamed or touched
                if 'rename' in content.lower() or 'mv ' in content.lower() or 'git' in content.lower() or 'bak' in content.lower():
                    print(f"=== Step {idx} ===")
                    print(content[:500])
                    print("Tool calls:", str(tool_calls)[:500])
                    print("-" * 40)
        except Exception as e:
            pass
