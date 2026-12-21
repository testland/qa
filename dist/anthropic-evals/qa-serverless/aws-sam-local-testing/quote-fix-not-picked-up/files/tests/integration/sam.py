import json
import subprocess


def invoke(function, event):
    proc = subprocess.run(
        ["sam", "local", "invoke", function, "--event", "-"],
        input=json.dumps(event),
        text=True,
        capture_output=True,
        check=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])
