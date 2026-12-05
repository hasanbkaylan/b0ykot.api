import json
import os
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import parse_lines, pick_preferred_name, sort_key


def run(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(args, text=True, capture_output=True, encoding="utf-8", check=check)


def get_brands_at(ref: str, filename: str) -> dict[str, str]:
    res = run(["git", "show", f"{ref}:{filename}"], check=False)
    if res.returncode != 0:
        return {}
    parsed = parse_lines(res.stdout.splitlines())
    return {k: pick_preferred_name(v) for k, v in parsed.items()}


def write_sorted(filename: str, brands_map: dict[str, str]):
    sorted_lines = sorted(brands_map.values(), key=sort_key)
    Path(filename).write_text("\n".join(sorted_lines) + "\n", encoding="utf-8")


def cleanup_merged_branches(default_branch: str, open_heads: set[str]):
    res = run(["git", "branch", "-r", "--merged", f"origin/{default_branch}"], check=False)
    if res.returncode != 0:
        return
    for line in res.stdout.splitlines():
        ref = line.strip()
        if not ref.startswith("origin/"):
            continue
        branch = ref[len("origin/"):]
        if branch in (default_branch, "HEAD") or " -> " in branch:
            continue
        if branch.startswith(("toplu-ekleme-", "toplu-oneri-")) and branch not in open_heads:
            print(f"Eski birleştirilmiş dal siliniyor: {branch}")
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

    for pr in prs:
        number = str(pr["number"])
        head = pr["headRefName"]
        base = pr["baseRefName"]

        if pr.get("isCrossRepository") or base != default_branch:
            continue
        if not head.startswith(("toplu-ekleme-", "toplu-oneri-")):
            continue

        # Zaten güncel main'i içeriyorsa atla
        up_to_date = run(
            ["git", "merge-base", "--is-ancestor", f"origin/{default_branch}", f"origin/{head}"],
            check=False,
        )
        if up_to_date.returncode == 0:
            print(f"PR #{number} ({head}) zaten güncel.")
            continue

        print(f"PR #{number} ({head}) güncel main ile birleştiriliyor...")
        base_res = run(["git", "merge-base", f"origin/{default_branch}", f"origin/{head}"], check=False)
        base_sha = base_res.stdout.strip()
        if not base_sha:
            continue

        base_boykot = get_brands_at(base_sha, "boykot.txt")
        base_degil = get_brands_at(base_sha, "boykotdegil.txt")
        pr_boykot = get_brands_at(f"origin/{head}", "boykot.txt")
        pr_degil = get_brands_at(f"origin/{head}", "boykotdegil.txt")

        added_boykot = set(pr_boykot) - set(base_boykot)
        added_degil = set(pr_degil) - set(base_degil)

        merged_boykot = dict(main_boykot)
        for k in added_boykot:
            if k not in merged_boykot and k not in main_degil:
                merged_boykot[k] = pr_boykot[k]

        merged_degil = dict(main_degil)
        for k in added_degil:
            if k not in merged_degil and k not in merged_boykot:
                merged_degil[k] = pr_degil[k]

        run(["git", "checkout", "-B", head, f"origin/{head}"])
        run(["git", "merge", "--no-commit", "--no-ff", f"origin/{default_branch}"], check=False)

        write_sorted("boykot.txt", merged_boykot)
        write_sorted("boykotdegil.txt", merged_degil)
        run(["git", "add", "boykot.txt", "boykotdegil.txt"])

        unmerged = run(["git", "diff", "--name-only", "--diff-filter=U"], check=False)
        if unmerged.stdout.strip():
            print(f"PR #{number} içinde farklı dosyalarda çakışma var, atlanıyor.")
            run(["git", "merge", "--abort"], check=False)
            continue

        # Birleştirme sonrası main ile hiçbir fark kalmadıysa PR'ı kapat
        diff_main = run(["git", "diff", "--quiet", f"origin/{default_branch}", "--", "boykot.txt", "boykotdegil.txt"], check=False)
        if diff_main.returncode == 0:
            run(["git", "merge", "--abort"], check=False)
            print(f"PR #{number} markaları zaten main'de var, kapatılıyor.")
            run([
                "gh", "pr", "close", number,
                "--comment", "Bu PR'daki tüm markalar zaten `main` dalına eklendiği için otomatik kapatıldı.",
                "--delete-branch",
            ], check=False)
            open_heads.discard(head)
            continue

        run(["git", "commit", "-m", f"chore: güncel {default_branch} ile çakışma çözüldü [skip ci]"])
        run(["git", "push", "origin", head])
        print(f"PR #{number} başarıyla güncellendi!")

    cleanup_merged_branches(default_branch, open_heads)


if __name__ == "__main__":
    main()
