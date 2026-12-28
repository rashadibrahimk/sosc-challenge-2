import base64
import binascii
import os
import re
from datetime import datetime, timezone
from urllib.parse import urlsplit

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request

load_dotenv()

app = Flask(__name__)

GITHUB_API_BASE = "https://api.github.com"
GITHUB_HOSTS = {"github.com", "www.github.com"}
REQUEST_TIMEOUT = 8
README_EXCERPT_LENGTH = 2000
USER_AGENT = "Repo-File-Tree-Tour-Guide/1.0"

OWNER_PATTERN = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")
REPO_PATTERN = re.compile(r"^[A-Za-z0-9._-]+$")


class GitHubAPIError(Exception):
    """An error from the GitHub API that should be returned to the client."""

    def __init__(self, status_code, code, message):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def parse_github_repo_url(raw_url):
    """Return (owner, repo) from a GitHub repo URL, or None if invalid."""
    if not isinstance(raw_url, str) or not raw_url.strip():
        return None

    candidate = raw_url.strip()
    if "://" not in candidate:
        candidate = "https://" + candidate

    try:
        parsed = urlsplit(candidate)
    except ValueError:
        return None

    if parsed.scheme not in ("http", "https"):
        return None
    if parsed.username or parsed.password:
        return None
    if (parsed.hostname or "").lower() not in GITHUB_HOSTS:
        return None

    # Extra path segments (e.g. /tree/main) are ignored.
    parts = [part for part in parsed.path.split("/") if part]
    if len(parts) < 2:
        return None

    owner, repo = parts[0], parts[1]
    if repo.lower().endswith(".git"):
        repo = repo[:-4]

    if not owner or not repo or owner in (".", "..") or repo in (".", ".."):
        return None
    if not OWNER_PATTERN.fullmatch(owner) or not REPO_PATTERN.fullmatch(repo):
        return None

    return owner, repo


def github_headers():
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = os.getenv("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _is_rate_limited(response):
    if response.status_code == 429:
        return True
    if response.status_code != 403:
        return False
    return (
        response.headers.get("X-RateLimit-Remaining") == "0"
        or "rate limit" in response.text.lower()
        or "abuse detection" in response.text.lower()
    )


def _rate_limit_message(response):
    message = "GitHub API rate limit exceeded. Try again later"
    reset = response.headers.get("X-RateLimit-Reset")
    if reset and reset.isdigit():
        reset_time = datetime.fromtimestamp(int(reset), tz=timezone.utc)
        message += f" (limit resets around {reset_time:%H:%M} UTC)"
    return message + ". Setting GITHUB_TOKEN raises the limit."


def github_get(path, params=None, allow_not_found=False):
    """Call the GitHub API and return decoded JSON, raising GitHubAPIError on failure."""
    try:
        response = requests.get(
            f"{GITHUB_API_BASE}{path}",
            headers=github_headers(),
            params=params,
            timeout=REQUEST_TIMEOUT,
        )
    except requests.Timeout as exc:
        raise GitHubAPIError(
            504, "GITHUB_TIMEOUT", "Timed out while contacting GitHub. Please try again."
        ) from exc
    except requests.RequestException as exc:
        raise GitHubAPIError(
            502,
            "GITHUB_NETWORK_ERROR",
            "Could not reach GitHub. Check your network connection and try again.",
        ) from exc

    if response.status_code == 404 and allow_not_found:
        return None

    if _is_rate_limited(response):
        raise GitHubAPIError(429, "GITHUB_RATE_LIMITED", _rate_limit_message(response))

    if response.status_code == 404:
        raise GitHubAPIError(
            404,
            "REPO_NOT_FOUND",
            "Repository not found. Check the URL or make sure the repository is public.",
        )

    if response.status_code == 403:
        raise GitHubAPIError(
            403,
            "GITHUB_FORBIDDEN",
            "GitHub denied access to this repository. It may be private or restricted.",
        )

    if response.status_code >= 400:
        raise GitHubAPIError(
            502,
            "GITHUB_API_ERROR",
            f"GitHub API returned an error (HTTP {response.status_code}).",
        )

    try:
        return response.json()
    except ValueError as exc:
        raise GitHubAPIError(
            502, "GITHUB_INVALID_RESPONSE", "GitHub returned an unreadable response."
        ) from exc


def decode_readme_excerpt(payload):
    """Return (truncated_text, filename) from a GitHub /readme response."""
    if not isinstance(payload, dict):
        return None, None

    filename = payload.get("name") or payload.get("path")
    content = payload.get("content")
    if not isinstance(content, str) or not content.strip():
        return None, filename

    if (payload.get("encoding") or "").lower() == "base64":
        try:
            raw_bytes = base64.b64decode(content)
        except (binascii.Error, ValueError):
            return None, filename
        text = raw_bytes.decode("utf-8", errors="replace")
    else:
        text = content

    text = text.strip()
    if not text:
        return None, filename

    if len(text) > README_EXCERPT_LENGTH:
        text = text[: README_EXCERPT_LENGTH - 1].rstrip() + "…"

    return text, filename


def error_response(status_code, code, message):
    return jsonify({"error": {"code": code, "message": message}}), status_code


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/repo")
def get_repo():
    owner, repo = parse_github_repo_url(request.args.get("url", "")) or (None, None)
    if owner is None:
        return error_response(
            400,
            "INVALID_REPO_URL",
            "Enter a valid GitHub repository URL like https://github.com/owner/repo.",
        )

    try:
        metadata = github_get(f"/repos/{owner}/{repo}")
        if not isinstance(metadata, dict):
            raise GitHubAPIError(
                502, "GITHUB_INVALID_RESPONSE", "GitHub returned an unreadable response."
            )

        default_branch = metadata.get("default_branch")
        ref_params = {"ref": default_branch} if default_branch else None

        # A 404 on contents after metadata succeeds usually means an empty repo.
        contents = github_get(
            f"/repos/{owner}/{repo}/contents",
            params=ref_params,
            allow_not_found=True,
        )
        readme_payload = github_get(
            f"/repos/{owner}/{repo}/readme",
            params=ref_params,
            allow_not_found=True,
        )
    except GitHubAPIError as exc:
        return error_response(exc.status_code, exc.code, exc.message)

    entries = []
    if isinstance(contents, list):
        for item in contents:
            if not isinstance(item, dict) or not item.get("name"):
                continue
            entries.append(
                {
                    "name": item.get("name"),
                    "type": item.get("type"),
                    "path": item.get("path", item.get("name")),
                    "size": item.get("size"),
                    "html_url": item.get("html_url"),
                }
            )

    readme_excerpt, readme_filename = decode_readme_excerpt(readme_payload)

    repo_info = {
        "owner": owner,
        "name": metadata.get("name") or repo,
        "full_name": metadata.get("full_name") or f"{owner}/{repo}",
        "description": metadata.get("description"),
        "default_branch": default_branch,
        "stars": metadata.get("stargazers_count") or 0,
        "html_url": metadata.get("html_url") or f"https://github.com/{owner}/{repo}",
        "language": metadata.get("language"),
    }

    return jsonify(
        {
            "repo": repo_info,
            "entries": entries,
            "readme_excerpt": readme_excerpt,
            "readme_filename": readme_filename,
        }
    )


if __name__ == "__main__":
    app.run(debug=True)
