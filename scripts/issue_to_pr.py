import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import load_brands, load_metadata, normalize, normalize_sources, pick_preferred_name, sort_key


def parse_issue_sections(body: str) -> dict[str, str]:
    sections: dict[str, list[str]] = {}
    current_header = None
    for line in body.replace("\r\n", "\n").splitlines():
        if line.startswith("### "):
            current_header = line[4:].strip()
            sections[current_header] = []
        elif current_header is not None:
            sections[current_header].append(line)
    return {k: "\n".join(v).strip() for k, v in sections.items()}


def run_cmd(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(args, text=True, capture_output=True, check=check)


def comment_on_issue(issue_number: str, message: str):
    run_cmd(["gh", "issue", "comment", issue_number, "--body", message], check=False)


def try_parse_json_items(raw: str) -> list[dict] | None:
    cleaned = raw.strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if m:
        cleaned = m.group(1).strip()
    if not (cleaned.startswith("[") or cleaned.startswith("{")):
        return None
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict) and isinstance(parsed.get("items"), list):
            return parsed["items"]
        if isinstance(parsed, list):
            return parsed
    except Exception:
        return None
    return None


def main():
    issue_number = os.environ.get("ISSUE_NUMBER", "").strip()
    issue_author = os.environ.get("ISSUE_AUTHOR", "").strip()
    issue_body = os.environ.get("ISSUE_BODY", "")
    default_branch = os.environ.get("DEFAULT_BRANCH", "main").strip() or "main"

    if not issue_number or not issue_body:
        return

    sections = parse_issue_sections(issue_body)
    target_raw = sections.get("Hedef Liste", "").strip().lower()
    if target_raw in ("boykot", "boykotdegil"):
        target_raw += ".txt"

    brands_raw = (
        sections.get("Eklenecek Markalar / Değişiklik Paketi")
        or sections.get("Eklenecek Markalar")
        or ""
    )
    source_note = sections.get("Kaynak / Açıklama", "").strip()

    boykot_map = {k: pick_preferred_name(v) for k, v in load_brands("boykot.txt").items()}
    degil_map = {k: pick_preferred_name(v) for k, v in load_brands("boykotdegil.txt").items()}
    meta_map = load_metadata("brands.json")

    json_items = try_parse_json_items(brands_raw)
    summary_lines: list[str] = []

    if json_items is not None:
        for item in json_items:
            if not isinstance(item, dict):
                continue
            name = str(item.get("name", "")).strip()
            status = str(item.get("status", "")).strip()
            if not name or status not in ("boykot", "boykot_degil"):
                continue

            new_key = normalize(name)
            orig_key = normalize(str(item.get("originalKey", "")).strip())
            if not new_key:
                continue

            if orig_key and orig_key != new_key:
                boykot_map.pop(orig_key, None)
                degil_map.pop(orig_key, None)
                meta_map.pop(orig_key, None)

            if status == "boykot":
                degil_map.pop(new_key, None)
                boykot_map[new_key] = name
                target_map, other_map = boykot_map, degil_map
            else:
                boykot_map.pop(new_key, None)
                degil_map[new_key] = name
                target_map, other_map = degil_map, boykot_map

            subs = item.get("sub_brands") or []
            if isinstance(subs, str):
                subs = [s.strip() for s in subs.split(",") if s.strip()]
            clean_subs = [str(s).strip() for s in subs if str(s).strip()]

            parent = str(item.get("parent", "")).strip()
            sources = normalize_sources(item)
            meta_entry = {
                "category": str(item.get("category", "")).strip(),
                "parent": parent,
                "sub_brands": clean_subs,
                "reason": "" if parent else str(item.get("reason", "")).strip(),
                "source": sources[0] if sources else "",
                "sources": sources,
                "logo": str(item.get("logo", "")).strip(),
            }
            if any(meta_entry.values()):
                meta_map[new_key] = meta_entry

            # Alt markaları otomatik olarak listeye ve üst marka bağına ekle
            for sub_name in clean_subs:
                sk = normalize(sub_name)
                if not sk or sk == new_key or sk in other_map:
                    continue
                if sk not in target_map:
                    target_map[sk] = sub_name
                sub_meta = dict(meta_map.get(sk) or {
                    "category": "",
                    "parent": "",
                    "sub_brands": [],
                    "reason": "",
                    "source": "",
                    "sources": [],
                    "logo": "",
                })
                if not sub_meta.get("parent"):
                    sub_meta["parent"] = name
                    sub_meta["reason"] = ""
                    meta_map[sk] = sub_meta

            summary_lines.append(f"- **{name}** (`{status}`)")
    else:
        if target_raw not in ("boykot.txt", "boykotdegil.txt"):
            comment_on_issue(issue_number, "Hedef liste `boykot.txt`, `boykotdegil.txt` veya `karma` olmalıdır.")
            return
        t_map = boykot_map if target_raw == "boykot.txt" else degil_map
        o_map = degil_map if target_raw == "boykot.txt" else boykot_map

        for line in brands_raw.splitlines():
            brand = line.strip()
            if not brand or brand.startswith("```") or brand == "_No response_":
                continue
            k = normalize(brand)
            if not k or k in o_map or k in t_map:
                continue
            t_map[k] = brand
            if source_note and source_note != "_No response_":
                is_url = source_note.startswith(("http://", "https://"))
                meta_map[k] = {
                    "category": "",
                    "parent": "",
                    "sub_brands": [],
                    "reason": "" if is_url else source_note,
                    "source": source_note if is_url else "",
                    "sources": [source_note] if is_url else [],
                    "logo": "",
                }
            summary_lines.append(f"- **{brand}** (`{target_raw}`)")

    if not summary_lines:
        comment_on_issue(issue_number, "Otomatik PR oluşturulmadı çünkü geçerli/yeni bir değişiklik bulunamadı.")
        return

    Path("boykot.txt").write_text("\n".join(sorted(boykot_map.values(), key=sort_key)) + "\n", encoding="utf-8")
    Path("boykotdegil.txt").write_text("\n".join(sorted(degil_map.values(), key=sort_key)) + "\n", encoding="utf-8")
    sorted_meta = {k: meta_map[k] for k in sorted(meta_map.keys()) if (k in boykot_map or k in degil_map)}
    Path("brands.json").write_text(json.dumps(sorted_meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    diff_check = run_cmd(["git", "status", "--porcelain"], check=False)
    if not diff_check.stdout.strip():
        comment_on_issue(issue_number, "Tüm bilgiler zaten güncel olduğu için PR oluşturulmadı.")
        return

    branch_name = f"toplu-oneri-{issue_number}-{int(time.time())}"
    run_cmd(["git", "config", "user.name", "github-actions[bot]"])
    run_cmd(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
    run_cmd(["git", "checkout", "-b", branch_name])
    run_cmd(["git", "add", "boykot.txt", "boykotdegil.txt", "brands.json"])

    commit_title = f"Marka listeleri güncellendi ({len(summary_lines)} değişiklik) [skip ci]"
    commit_cmd = ["git", "commit", "-m", commit_title]
    if issue_author:
        commit_body = (
            f"Öneren: @{issue_author}\n\n"
            f"Co-authored-by: {issue_author} <{issue_author}@users.noreply.github.com>"
        )
        commit_cmd.extend(["-m", commit_body])
    run_cmd(commit_cmd)
    run_cmd(["git", "push", "-u", "origin", branch_name])

    pr_lines = [
        f"Closes #{issue_number}",
        "",
        f"**Öneren:** @{issue_author}",
        f"**Değişiklik Sayısı:** {len(summary_lines)}",
        "",
        "### Değişiklikler",
        *summary_lines,
    ]
    if source_note and source_note != "_No response_":
        pr_lines.extend(["", "### Açıklama", source_note])

    pr_body_path = Path("/tmp/pr_body.md")
    pr_body_path.write_text("\n".join(pr_lines), encoding="utf-8")

    pr_res = run_cmd([
        "gh", "pr", "create",
        "--base", default_branch,
        "--head", branch_name,
        "--title", f"Marka listeleri güncellendi ({len(summary_lines)} değişiklik) (#{issue_number})",
        "--body-file", str(pr_body_path),
    ])
    comment_on_issue(issue_number, f"✅ **{len(summary_lines)} değişiklik** için PR oluşturuldu: {pr_res.stdout.strip()}")


if __name__ == "__main__":
    main()
