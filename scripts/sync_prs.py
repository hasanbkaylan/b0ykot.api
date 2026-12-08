import json
import os
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import normalize, parse_lines, pick_preferred_name, sort_key


def run(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(args, text=True, capture_output=True, encoding="utf-8", check=check)


def get_brands_at(ref: str, filename: str) -> dict[str, str]:
    res = run(["git", "show", f"{ref}:{filename}"], check=False)
    if res.returncode != 0:
        return {}
    parsed = parse_lines(res.stdout.splitlines())
    return {k: pick_preferred_name(v) for k, v in parsed.items()}


def get_meta_at(ref: str, filename: str = "brands.json") -> dict[str, dict]:
    res = run(["git", "show", f"{ref}:{filename}"], check=False)
    if res.returncode != 0 or not res.stdout.strip():
        return {}
    try:
        data = json.loads(res.stdout)
        return {normalize(k): v for k, v in data.items() if isinstance(v, dict)} if isinstance(data, dict) else {}
    except Exception:
        return {}


def write_sorted(filename: str, brands_map: dict[str, str]):
    sorted_lines = sorted(brands_map.values(), key=sort_key)
    Path(filename).write_text("\n".join(sorted_lines) + "\n", encoding="utf-8")


def cleanup_orphaned_branches(default_branch: str, open_heads: set[str]):
    res = run(["git", "for-each-ref", "--format=%(refname:short)", "refs/remotes/origin/"], check=False)
    if res.returncode != 0:
        return
    for ref in res.stdout.splitlines():
        ref = ref.strip()
        if not ref.startswith("origin/"):
            continue
        branch = ref[len("origin/"):]
        if branch in (default_branch, "HEAD") or " -> " in branch:
            continue
        if branch.startswith(("toplu-ekleme-", "toplu-oneri-")) and branch not in open_heads:
            run(["git", "push", "origin", "--delete", branch], check=False)


def main():
    default_branch = os.environ.get("DEFAULT_BRANCH", "main").strip() or "main"

    run(["git", "config", "user.name", "github-actions[bot]"])
    run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])

    pr_list_res = run([
        "gh", "pr", "list",
        "--state", "open",
        "--limit", "50",
        "--json", "number,headRefName,baseRefName,isCrossRepository",
    ])
    prs = json.loads(pr_list_res.stdout or "[]")
    open_heads = {p["headRefName"] for p in prs}

    main_boykot = get_brands_at(f"origin/{default_branch}", "boykot.txt")
    main_degil = get_brands_at(f"origin/{default_branch}", "boykotdegil.txt")
    main_meta = get_meta_at(f"origin/{default_branch}")

    for pr in prs:
        number = str(pr["number"])
        head = pr["headRefName"]
        base = pr["baseRefName"]

        if pr.get("isCrossRepository") or base != default_branch:
            continue
        if not head.startswith(("toplu-ekleme-", "toplu-oneri-")):
            continue

        up_to_date = run(
            ["git", "merge-base", "--is-ancestor", f"origin/{default_branch}", f"origin/{head}"],
            check=False,
        )
        if up_to_date.returncode == 0:
            continue

        base_res = run(["git", "merge-base", f"origin/{default_branch}", f"origin/{head}"], check=False)
        base_sha = base_res.stdout.strip()
        if not base_sha:
            continue

        base_boykot = get_brands_at(base_sha, "boykot.txt")
        base_degil = get_brands_at(base_sha, "boykotdegil.txt")
        base_meta = get_meta_at(base_sha)

        pr_boykot = get_brands_at(f"origin/{head}", "boykot.txt")
        pr_degil = get_brands_at(f"origin/{head}", "boykotdegil.txt")
        pr_meta = get_meta_at(f"origin/{head}")

        merged_boykot = dict(main_boykot)
        for k in set(pr_boykot) - set(base_boykot):
            if k not in merged_boykot and k not in main_degil:
                merged_boykot[k] = pr_boykot[k]

        merged_degil = dict(main_degil)
        for k in set(pr_degil) - set(base_degil):
            if k not in merged_degil and k not in merged_boykot:
                merged_degil[k] = pr_degil[k]

        merged_meta = dict(main_meta)
        for k, v in pr_meta.items():
            if base_meta.get(k) != v:
                merged_meta[k] = v

        run(["git", "checkout", "-B", head, f"origin/{head}"])
        run(["git", "merge", "--no-commit", "--no-ff", f"origin/{default_branch}"], check=False)

        write_sorted("boykot.txt", merged_boykot)
        write_sorted("boykotdegil.txt", merged_degil)
        sorted_meta = {k: merged_meta[k] for k in sorted(merged_meta) if (k in merged_boykot or k in merged_degil)}
        Path("brands.json").write_text(json.dumps(sorted_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        run(["git", "add", "boykot.txt", "boykotdegil.txt", "brands.json"])

        unmerged = run(["git", "diff", "--name-only", "--diff-filter=U"], check=False)
        if unmerged.stdout.strip():
            run(["git", "merge", "--abort"], check=False)
            continue

        diff_main = run(
            ["git", "diff", "--quiet", f"origin/{default_branch}", "--", "boykot.txt", "boykotdegil.txt", "brands.json"],
            check=False,
        )
        if diff_main.returncode == 0:
            run(["git", "merge", "--abort"], check=False)
            run([
                "gh", "pr", "close", number,
                "--comment", "Bu PR'daki tüm değişiklikler zaten `main` dalına işlendiği için otomatik kapatıldı.",
                "--delete-branch",
            ], check=False)
            open_heads.discard(head)
            continue

        run(["git", "commit", "-m", f"chore: güncel {default_branch} ile çakışma çözüldü [skip ci]"])
        run(["git", "push", "origin", head])

    cleanup_orphaned_branches(default_branch, open_heads)


if __name__ == "__main__":
    main()
