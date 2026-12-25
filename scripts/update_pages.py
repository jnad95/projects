#!/usr/bin/env python3
"""Refresh pages-data.json by discovering all GitHub Pages repos and checking live status."""

from __future__ import annotations

import datetime as dt
import html
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
METADATA_PATH = ROOT / "metadata.json"
OUTPUT_PATH = ROOT / "pages-data.json"
API_BASE = "https://api.github.com"
USER_AGENT = "jnad95-projects-hub-updater"


def gh_get_json(url: str, token: str | None = None) -> Any:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def list_all_repos(username: str, token: str | None) -> list[dict[str, Any]]:
    repos: list[dict[str, Any]] = []
    page = 1
    while page <= 10:
        url = f"{API_BASE}/users/{username}/repos?type=owner&per_page=100&sort=pushed&page={page}"
        batch = gh_get_json(url, token)
        if not isinstance(batch, list) or not batch:
            break
        repos.extend(batch)
        if len(batch) < 100:
            break
        page += 1
    return repos


def probe_site(url: str) -> tuple[int | None, bool, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; ProjectsHubBot/1.0)"})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            status = getattr(resp, "status", 200)
            body = resp.read(24576).decode("utf-8", errors="ignore")
            m = re.search(r"<title[^>]*>(.*?)</title>", body, re.S | re.I)
            title = html.unescape(re.sub(r"\s+", " ", m.group(1)).strip()) if m else ""
            return status, 200 <= status < 400, title
    except urllib.error.HTTPError as exc:
        return exc.code, False, ""
    except Exception:
        return None, False, ""


def prettify_name(name: str) -> str:
    if name.lower().endswith(".github.io"):
        return name
    return re.sub(r"[-_]+", " ", name).title()


def infer_category(name: str, description: str) -> str:
    hay = f"{name} {description}".lower()
    if re.search(r"game|snake|tetris|pacman|pinball|brick|arcade|maze", hay):
        return "Games"
    if name.lower().endswith(".github.io"):
        return "Sites"
    return "Apps"


def default_pages_url(username: str, repo_name: str) -> str:
    if repo_name.lower() == f"{username}.github.io".lower():
        return f"https://{username}.github.io/"
    return f"https://{username}.github.io/{repo_name}/"


def main() -> int:
    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    username: str = metadata["username"]
    excluded = {r.lower() for r in metadata.get("excluded_repos", [])}
    overrides: dict[str, dict[str, Any]] = metadata.get("overrides", {})
    token = os.environ.get("GITHUB_TOKEN") or None

    previous_sites: dict[str, dict[str, Any]] = {}
    if OUTPUT_PATH.exists():
        try:
            prev_data = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
            for item in prev_data.get("sites", []):
                if isinstance(item, dict) and "name" in item:
                    previous_sites[item["name"].lower()] = item
        except Exception:
            pass

    try:
        repos = list_all_repos(username, token)
    except Exception as exc:
        print(f"Warning: failed to fetch repositories ({exc}); keeping existing {OUTPUT_PATH.name}", file=sys.stderr)
        return 0 if OUTPUT_PATH.exists() else 1

    sites: list[dict[str, Any]] = []
    for repo in repos:
        if not repo.get("has_pages") or repo.get("private"):
            continue
        name = repo["name"]
        if name.lower() in excluded:
            continue

        ov = overrides.get(name, {})
        prev = previous_sites.get(name.lower(), {})

        pages_url = prev.get("pages_url") or default_pages_url(username, name)
        build_type = prev.get("build_type", "workflow")
        if token and os.environ.get("GITHUB_ACTIONS") != "true":
            try:
                pages_info = gh_get_json(f"{API_BASE}/repos/{username}/{name}/pages", token)
                if isinstance(pages_info, dict):
                    pages_url = pages_info.get("html_url") or pages_url
                    build_type = pages_info.get("build_type") or build_type
            except urllib.error.HTTPError as exc:
                if exc.code not in (403, 404):
                    print(f"Note: could not read /pages for {name}: {exc}", file=sys.stderr)
            except Exception as exc:
                print(f"Note: could not read /pages for {name}: {exc}", file=sys.stderr)

        http_status, online, page_title = probe_site(pages_url)
        category = ov.get("category") or prev.get("category") or infer_category(name, repo.get("description") or "")
        language = repo.get("language") or ov.get("language") or ("Jekyll" if name.lower().endswith(".github.io") else "Static")
        description = ov.get("description") or repo.get("description") or prev.get("description") or "GitHub Pages site hosted from this repository."

        sites.append(
            {
                "name": name,
                "title": ov.get("title") or prev.get("title") or prettify_name(name),
                "page_title": page_title or prev.get("page_title", ""),
                "category": category,
                "description": description,
                "pages_url": pages_url,
                "repo_url": repo.get("html_url") or f"https://github.com/{username}/{name}",
                "language": language,
                "stars": int(repo.get("stargazers_count") or 0),
                "default_branch": repo.get("default_branch") or "main",
                "build_type": build_type,
                "pushed_at": repo.get("pushed_at"),
                "updated_at": repo.get("updated_at"),
                "archived": bool(repo.get("archived")),
                "http_status": http_status,
                "online": online,
                "icon": ov.get("icon") or prev.get("icon") or ("bricks" if category == "Games" else "globe"),
                "accent": ov.get("accent") or prev.get("accent") or ("#f97316" if category == "Games" else "#38bdf8"),
                "featured": bool(ov.get("featured", False)),
                "legacy": bool(ov.get("legacy", False)),
            }
        )

    sites.sort(key=lambda s: s.get("pushed_at") or "", reverse=True)
    payload = {
        "username": username,
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "actions" if os.environ.get("GITHUB_ACTIONS") == "true" else "script",
        "total": len(sites),
        "online": sum(1 for s in sites if s.get("online")),
        "sites": sites,
    }
    OUTPUT_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(sites)} GitHub Pages ({payload['online']} online) to {OUTPUT_PATH.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
