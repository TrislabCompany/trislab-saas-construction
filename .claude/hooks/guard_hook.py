"""PreToolUse hook for builder sessions (D-49, docs/v2/factory-lanes.md section 4.5). Copy the entry from
docs/v2/hooks-template.md into a repository's .claude/settings.json. Reads the tool call as JSON on stdin; exit 2
with a message on stderr refuses it.

Refuses: `gh pr merge` (a person merges); an edit inside a main clone (work happens in a worktree); an edit outside
the Allowed paths of the TASK.md in the worktree; a heavy run (dotnet test, playwright, docker build,
docker compose up --build) while the session holds no slot, see `product.py slot`.
"""
import json
import os
import re
import subprocess
import sys

HEAVY = re.compile(r"\b(dotnet\s+test|playwright\s+test|docker\s+build|docker\s+compose\s+up\b.*--build|npx\s+playwright)")
MERGE = re.compile(r"\bgh\s+pr\s+merge\b")


def _top(path):
    d = path
    while d and not os.path.isdir(d) and os.path.dirname(d) != d:
        d = os.path.dirname(d)
    r = subprocess.run(["git", "-C", d, "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ""


def allowed_paths(task_file):
    """The paths listed after `Allowed paths:` in TASK.md, or None when the line names none."""
    if not os.path.isfile(task_file):
        return None
    for ln in open(task_file, encoding="utf-8"):
        m = re.match(r"- \*\*Allowed paths:\*\* (.*?)(?:;|$)", ln)
        if m:
            parts = [p.strip() for p in m.group(1).split(",")]
            return None if parts[0].startswith("the folders of this item") else parts
    return None


def decide(call, slots_held=None):
    """Returns a refusal message, or None to allow. slots_held: names holding a slot, None when unknown."""
    tool, inp, cwd = call.get("tool_name"), call.get("tool_input") or {}, call.get("cwd") or os.getcwd()
    if tool == "Bash":
        cmd = inp.get("command", "")
        if MERGE.search(cmd):
            return "A person merges; an agent never runs gh pr merge."
        if HEAVY.search(cmd) and slots_held is not None and os.path.basename(_top(cwd)) not in slots_held:
            return "Heavy run: take a slot first with `python scripts/product.py slot take <worktree folder>` (two at most)."
        return None
    if tool in ("Edit", "Write", "NotebookEdit"):
        path = os.path.abspath(inp.get("file_path") or inp.get("notebook_path") or "")
        top = _top(path)
        if top and os.path.isdir(os.path.join(top, ".git")):
            return f"{top} is a main clone: work in your own worktree."
        allowed = allowed_paths(os.path.join(top, "TASK.md")) if top else None
        if allowed and not any(os.path.relpath(path, top).replace("\\", "/").startswith(a.strip("/")) for a in allowed):
            return f"{path} is outside the Allowed paths of TASK.md ({', '.join(allowed)}): ask the person who started you."
    return None


def slots_held(ws):
    d = os.path.join(ws, ".slots")
    if not os.path.isdir(d):
        return []
    out = []
    for f in os.listdir(d):
        try:
            out.append(json.load(open(os.path.join(d, f), encoding="utf-8"))["name"])
        except (OSError, ValueError, KeyError):
            pass
    return out


def main():
    call = json.load(sys.stdin)
    top = _top(call.get("cwd") or os.getcwd())
    msg = decide(call, slots_held(os.path.dirname(top)) if top else None)
    if msg:
        print(msg, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
