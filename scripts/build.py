import hashlib
import json
import os
import re
import shutil
import subprocess
import unicodedata
import urllib.request
from datetime import datetime, timezone

TR_ASCII_MAP = str.maketrans({
    "ç": "c", "Ç": "C",
    "ğ": "g", "Ğ": "G",
    "ı": "i", "İ": "I",
    "ö": "o", "Ö": "O",
    "ş": "s", "Ş": "S",
    "ü": "u", "Ü": "U",
    "é": "e", "É": "E",
})

SITE_URL = "https://hasanbkaylan.github.io/b0ykot.api"


def normalize(text: str) -> str:
    text = text.translate(TR_ASCII_MAP).replace("I", "i").lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", text)


def parse_lines(lines: list[str]) -> dict[str, list[str]]:
    brands: dict[str, list[str]] = {}
    for line in lines:
        raw = line.strip()
        if not raw or raw.startswith("#"):
            continue
        key = normalize(raw)
        if not key:
            continue
        if key not in brands:
            brands[key] = []
        if raw not in brands[key]:
            brands[key].append(raw)
    return brands


def load_brands(filename: str) -> dict[str, list[str]]:
    with open(filename, "r", encoding="utf-8") as f:
        return parse_lines(f.readlines())


def normalize_sources(v: dict) -> list[str]:
    srcs: list[str] = []
    raw_list = v.get("sources") or []
    if isinstance(raw_list, str):
        raw_list = [raw_list]
    for s in raw_list:
        val = str(s).strip()
        if val and val not in srcs:
            srcs.append(val)
    single = str(v.get("source", "")).strip()
    if single and single not in srcs:
        srcs.insert(0, single)
    return srcs


def load_metadata(filename: str = "brands.json") -> dict[str, dict]:
    if not os.path.exists(filename):
        return {}
    try:
        with open(filename, "r", encoding="utf-8") as f:
            raw = json.load(f)
        if not isinstance(raw, dict):
            return {}
        cleaned: dict[str, dict] = {}
        for k, v in raw.items():
            if not isinstance(v, dict):
                continue
            nk = normalize(k) or normalize(v.get("name", ""))
            if not nk:
                continue
            subs = v.get("sub_brands") or []
            if isinstance(subs, str):
                subs = [s.strip() for s in subs.split(",") if s.strip()]
            sources = normalize_sources(v)
            cleaned[nk] = {
                "category": str(v.get("category", "")).strip(),
                "parent": str(v.get("parent", "")).strip(),
                "sub_brands": [str(s).strip() for s in subs if str(s).strip()],
                "reason": str(v.get("reason", "")).strip(),
                "source": sources[0] if sources else "",
                "sources": sources,
                "logo": str(v.get("logo", "")).strip(),
            }
        return cleaned
    except Exception:
        return {}


def pick_preferred_name(names: list[str]) -> str:
    return max(
        names,
        key=lambda s: (
            any(ord(c) > 127 for c in s),
            any(c in "-'’ " for c in s),
            len(s),
        ),
    )


def sort_key(name: str) -> tuple[str, str]:
    return (normalize(name), name.casefold())


def generate_variants(name: str) -> list[str]:
    normalized_quote = name.replace("’", "'")
    bases = {
        name,
        normalized_quote,
        name.replace("-", " "),
        name.replace("-", ""),
        normalized_quote.replace("'", ""),
        normalized_quote.replace("-", " ").replace("'", ""),
        normalized_quote.replace("-", "").replace("'", ""),
    }

    variants = set()
    for item in bases:
        if not item:
            continue
        variants.add(item)
        ascii_item = item.translate(TR_ASCII_MAP)
        ascii_item = "".join(
            c
            for c in unicodedata.normalize("NFKD", ascii_item)
            if not unicodedata.combining(c)
        )
        if ascii_item:
            variants.add(ascii_item)

    return sorted(variants)


def fetch_github_commit_authors() -> dict[str, dict[str, str]]:
    repo = os.environ.get("GITHUB_REPOSITORY", "hasanbkaylan/b0ykot.api")
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    url = f"https://api.github.com/repos/{repo}/commits?per_page=100"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "b0ykot-api-builder",
            **({"Authorization": f"Bearer {token}"} if token else {}),
        },
    )
    authors: dict[str, dict[str, str]] = {}
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for item in data:
            sha = item.get("sha")
            author = item.get("author") or item.get("committer")
            if sha and author and author.get("login"):
                authors[sha] = {
                    "login": author["login"],
                    "avatar_url": author.get("avatar_url") or f"https://github.com/{author['login']}.png?size=64",
                }
    except Exception:
        pass
    return authors


def get_commit_meta(commit_ref: str) -> tuple[str, str, str, str] | None:
    try:
        res = subprocess.run(
            ["git", "show", "-s", "--format=%H%x1f%an%x1f%ae%x1f%b", commit_ref],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        if res.returncode != 0 or not res.stdout.strip():
            return None
        parts = res.stdout.strip().split("\x1f", 3)
        if len(parts) < 4:
            parts.extend([""] * (4 - len(parts)))
        return parts[0], parts[1], parts[2], parts[3]
    except Exception:
        return None


def resolve_author(
    commit_hash: str,
    subject: str,
    author_name: str,
    author_email: str,
    body: str,
    gh_authors: dict[str, dict[str, str]],
) -> dict[str, str]:
    candidates = [(commit_hash, author_name, author_email, body)]

    if subject.startswith("Merge pull request #"):
        pr_meta = get_commit_meta(f"{commit_hash}^2")
        if pr_meta:
            candidates.insert(0, pr_meta)

    for c_hash, c_name, c_email, c_body in candidates:
        m_oneren = re.search(r"Öneren:\s*@([A-Za-z0-9-]+)", c_body)
        if m_oneren:
            login = m_oneren.group(1)
            return {
                "name": login,
                "login": login,
                "avatar_url": f"https://github.com/{login}.png?size=64",
            }

        m_co = re.search(r"Co-authored-by:\s*([A-Za-z0-9-]+)\s*<", c_body, re.IGNORECASE)
        if m_co and "github-actions" not in m_co.group(1).lower():
            login = m_co.group(1)
            return {
                "name": login,
                "login": login,
                "avatar_url": f"https://github.com/{login}.png?size=64",
            }

        gh = gh_authors.get(c_hash)
        if gh and "github-actions" not in gh["login"].lower():
            return {
                "name": c_name if c_name and "github-actions" not in c_name.lower() else gh["login"],
                "login": gh["login"],
                "avatar_url": gh["avatar_url"],
            }

        m_noreply = re.match(r"^(?:\d+\+)?([A-Za-z0-9-]+)@users\.noreply\.github\.com$", c_email.strip(), re.IGNORECASE)
        if m_noreply and "github-actions" not in m_noreply.group(1).lower():
            login = m_noreply.group(1)
            return {
                "name": c_name or login,
                "login": login,
                "avatar_url": f"https://github.com/{login}.png?size=64",
            }

    m_merge = re.search(r"from\s+([A-Za-z0-9-]+)/", subject)
    if m_merge and "github-actions" not in m_merge.group(1).lower():
        login = m_merge.group(1)
        return {
            "name": login,
            "login": login,
            "avatar_url": f"https://github.com/{login}.png?size=64",
        }

    fallback_login = "hasanbkaylan"
    clean_name = author_name if author_name and "github-actions" not in author_name.lower() else fallback_login
    return {
        "name": clean_name,
        "login": fallback_login,
        "avatar_url": f"https://github.com/{fallback_login}.png?size=64",
    }


def format_history_message(
    raw_message: str,
    b_added: list[str],
    b_removed: list[str],
    d_added: list[str],
    d_removed: list[str],
) -> str:
    technical_prefixes = (
        "Merge pull request #",
        "feat(",
        "feat:",
        "Update boykot",
        "Update boykotdegil",
        "chore:",
    )
    if raw_message and not raw_message.startswith(technical_prefixes):
        return raw_message

    parts = []
    if b_added or b_removed:
        sub = []
        if b_added:
            sub.append(f"{len(b_added)} eklendi")
        if b_removed:
            sub.append(f"{len(b_removed)} çıkarıldı")
        parts.append(f"Boykot listesi ({', '.join(sub)})")

    if d_added or d_removed:
        sub = []
        if d_added:
            sub.append(f"{len(d_added)} eklendi")
        if d_removed:
            sub.append(f"{len(d_removed)} çıkarıldı")
        parts.append(f"Boykot değil listesi ({', '.join(sub)})")

    return " · ".join(parts) if parts else "Marka listeleri güncellendi"


def get_git_brands_at(commit_ref: str, filename: str) -> dict[str, str]:
    try:
        res = subprocess.run(
            ["git", "show", f"{commit_ref}:{filename}"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        if res.returncode != 0:
            return {}
        parsed = parse_lines(res.stdout.splitlines())
        return {k: pick_preferred_name(v) for k, v in parsed.items()}
    except Exception:
        return {}


def build_history(limit: int = 40) -> list[dict]:
    updates: list[dict] = []
    gh_authors = fetch_github_commit_authors()
    try:
        res = subprocess.run(
            [
                "git", "log", f"-n{limit}",
                "--format=%H%x1f%aI%x1f%s%x1f%an%x1f%ae%x1f%b%x1e",
                "--", "boykot.txt", "boykotdegil.txt",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        if res.returncode != 0 or not res.stdout.strip():
            return updates

        for record in res.stdout.split("\x1e"):
            record = record.strip()
            if not record:
                continue
            parts = record.split("\x1f", 5)
            if len(parts) < 5:
                continue
            while len(parts) < 6:
                parts.append("")
            commit_hash, commit_date, message, author_name, author_email, body = parts

            cur_b = get_git_brands_at(commit_hash, "boykot.txt")
            prev_b = get_git_brands_at(f"{commit_hash}^", "boykot.txt")

            cur_d = get_git_brands_at(commit_hash, "boykotdegil.txt")
            prev_d = get_git_brands_at(f"{commit_hash}^", "boykotdegil.txt")

            b_added = sorted((cur_b[k] for k in (set(cur_b) - set(prev_b))), key=sort_key)
            b_removed = sorted((prev_b[k] for k in (set(prev_b) - set(cur_b))), key=sort_key)

            d_added = sorted((cur_d[k] for k in (set(cur_d) - set(prev_d))), key=sort_key)
            d_removed = sorted((prev_d[k] for k in (set(prev_d) - set(cur_d))), key=sort_key)

            if not (b_added or b_removed or d_added or d_removed):
                continue

            author_info = resolve_author(
                commit_hash, message, author_name, author_email, body, gh_authors
            )
            clean_message = format_history_message(
                message, b_added, b_removed, d_added, d_removed
            )

            updates.append({
                "hash": commit_hash[:7],
                "date": commit_date,
                "message": clean_message,
                "author": author_info,
                "boykot": {"added": b_added, "removed": b_removed},
                "boykot_degil": {"added": d_added, "removed": d_removed},
            })
    except Exception:
        return []

    return updates


def copy_template_with_hash(src: str, dest: str, data_hash: str):
    content = open(src, "r", encoding="utf-8").read()
    content = content.replace("__BUILD_HASH__", data_hash)
    with open(dest, "w", encoding="utf-8") as f:
        f.write(content)


def main():
    boykot_raw = load_brands("boykot.txt")
    degil_raw = load_brands("boykotdegil.txt")
    metadata = load_metadata("brands.json")

    boykot = {k: pick_preferred_name(v) for k, v in boykot_raw.items()}
    boykot_degil = {k: pick_preferred_name(v) for k, v in degil_raw.items()}

    conflicts = set(boykot.keys()) & set(boykot_degil.keys())
    if conflicts:
        conflict_names = [f"{boykot[k]} / {boykot_degil[k]}" for k in sorted(conflicts)]
        raise ValueError(
            "HATA: Hem boykot.txt hem boykotdegil.txt içinde bulunan markalar var:\n- "
            + "\n- ".join(conflict_names)
        )

    # Alt markalara eklenenleri otomatik olarak listeye ve üst marka bağına işle
    inferred_parent: dict[str, str] = {}
    for pk, pmeta in list(metadata.items()):
        if pk in boykot:
            p_name, target_dict, other_dict, raw_dict = boykot[pk], boykot, boykot_degil, boykot_raw
        elif pk in boykot_degil:
            p_name, target_dict, other_dict, raw_dict = boykot_degil[pk], boykot_degil, boykot, degil_raw
        else:
            continue

        for sub_name in pmeta.get("sub_brands", []):
            sk = normalize(sub_name)
            if not sk or sk == pk or sk in other_dict:
                continue
            if sk not in target_dict:
                target_dict[sk] = sub_name
                raw_dict[sk] = [sub_name]
            if not metadata.get(sk, {}).get("parent") and sk not in inferred_parent:
                inferred_parent[sk] = p_name

    boykot_list = sorted(boykot.values(), key=sort_key)
    degil_list = sorted(boykot_degil.values(), key=sort_key)

    with open("boykot.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(boykot_list) + "\n")

    with open("boykotdegil.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(degil_list) + "\n")

    reverse_subs: dict[str, set[str]] = {}
    all_keys = {**{k: (n, "boykot") for k, n in boykot.items()}, **{k: (n, "boykot_degil") for k, n in boykot_degil.items()}}
    for key, (name, _) in all_keys.items():
        parent_name = metadata.get(key, {}).get("parent") or inferred_parent.get(key, "")
        if parent_name:
            pk = normalize(parent_name)
            if pk and pk != key:
                reverse_subs.setdefault(pk, set()).add(name)

    lookup: dict[str, dict] = {}
    for key in sorted(all_keys.keys()):
        name, status = all_keys[key]
        meta_item = metadata.get(key, {})
        manual_subs = set(meta_item.get("sub_brands", []))
        auto_subs = reverse_subs.get(key, set())
        merged_subs = sorted(manual_subs | auto_subs, key=sort_key)
        sources = meta_item.get("sources", [])
        parent = meta_item.get("parent") or inferred_parent.get(key, "")
        reason = "" if parent else meta_item.get("reason", "")
        lookup[key] = {
            "name": name,
            "status": status,
            "category": meta_item.get("category", ""),
            "parent": parent,
            "sub_brands": merged_subs,
            "reason": reason,
            "source": sources[0] if sources else "",
            "sources": sources,
            "logo": meta_item.get("logo", ""),
        }

    brands_entries = sorted(lookup.values(), key=lambda item: sort_key(item["name"]))

    os.makedirs("dist/v1", exist_ok=True)

    shutil.copyfile("boykot.txt", "dist/boykot.txt")
    shutil.copyfile("boykotdegil.txt", "dist/boykotdegil.txt")
    if os.path.exists("openapi.yaml"):
        shutil.copyfile("openapi.yaml", "dist/openapi.yaml")
    if os.path.exists("assets"):
        shutil.copytree("assets", "dist/assets", dirs_exist_ok=True)

    with open("dist/v1/boykot.json", "w", encoding="utf-8") as f:
        json.dump(boykot_list, f, ensure_ascii=False, indent=2)

    with open("dist/v1/boykotdegil.json", "w", encoding="utf-8") as f:
        json.dump(degil_list, f, ensure_ascii=False, indent=2)

    with open("dist/v1/lookup.json", "w", encoding="utf-8") as f:
        json.dump(lookup, f, ensure_ascii=False, indent=2)

    with open("dist/v1/brands.json", "w", encoding="utf-8") as f:
        json.dump(brands_entries, f, ensure_ascii=False, indent=2)

    now_utc = datetime.now(timezone.utc)
    now_iso = now_utc.isoformat()
    data_version = now_utc.strftime("%Y.%m.%d.%H%M")

    canonical_payload = json.dumps(brands_entries, ensure_ascii=False, sort_keys=True)
    data_hash = hashlib.sha256(canonical_payload.encode("utf-8")).hexdigest()[:16]

    meta_data = {
        "schema_version": 1,
        "data_version": data_version,
        "hash": data_hash,
        "updated_at": now_iso,
        "counts": {
            "boykot": len(boykot_list),
            "boykot_degil": len(degil_list),
            "total": len(boykot_list) + len(degil_list),
        },
    }
    with open("dist/v1/meta.json", "w", encoding="utf-8") as f:
        json.dump(meta_data, f, ensure_ascii=False, indent=2)

    all_data = {
        **meta_data,
        "boykot": boykot_list,
        "boykot_degil": degil_list,
        "entries": brands_entries,
    }
    with open("dist/v1/all.json", "w", encoding="utf-8") as f:
        json.dump(all_data, f, ensure_ascii=False, indent=2)

    boykot_variants = sorted(
        {v for names in boykot_raw.values() for name in names for v in generate_variants(name)},
        key=sort_key,
    )
    degil_variants = sorted(
        {v for names in degil_raw.values() for name in names for v in generate_variants(name)},
        key=sort_key,
    )

    with open("dist/v1/boykot-variants.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(boykot_variants) + "\n")

    with open("dist/v1/boykotdegil-variants.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(degil_variants) + "\n")

    history_data = {
        "updated_at": now_iso,
        "updates": build_history(),
    }
    with open("dist/v1/history.json", "w", encoding="utf-8") as f:
        json.dump(history_data, f, ensure_ascii=False, indent=2)

    robots_txt = f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n"
    with open("dist/robots.txt", "w", encoding="utf-8") as f:
        f.write(robots_txt)

    today = now_utc.strftime("%Y-%m-%d")
    sitemap_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>{SITE_URL}/</loc>
    <lastmod>{today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>{SITE_URL}/markalar.html</loc>
    <lastmod>{today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>
"""
    with open("dist/sitemap.xml", "w", encoding="utf-8") as f:
        f.write(sitemap_xml)

    shutil.copyfile("templates/style.css", "dist/style.css")
    shutil.copyfile("templates/shared.js", "dist/shared.js")
    copy_template_with_hash("templates/index.html", "dist/index.html", data_hash)
    copy_template_with_hash("templates/markalar.html", "dist/markalar.html", data_hash)

    print(
        f"Başarılı! Hash: {data_hash} | Boykot: {len(boykot_list)}, "
        f"Boykot Değil: {len(degil_list)}, Geçmiş: {len(history_data['updates'])}"
    )


if __name__ == "__main__":
    main()
