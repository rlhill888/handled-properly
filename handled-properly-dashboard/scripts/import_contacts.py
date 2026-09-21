#!/usr/bin/env python3
"""One-off import: sanitizes docs/subscribed_email_audience_export_*.csv
(a Mailchimp-style audience export with ~50 marketing-only columns) down to
what public.contacts actually stores (name, email, phone, created_at), plus
its "Category" column (e.g. "Model, Attendee, Press/Media" -> 8 atomic
values: Attendee, Model, Press/Media, Designer, Volunteer, VIP/Influencer,
Vendor, Agent) mapped onto public.categories / contact_categories. Every
other column that has a value goes into contacts.metadata (jsonb), keyed
by its original CSV header (e.g. "Instagram", "Birthday",
"Bust-Waist-Hips Measurements") -- viewable in the admin UI via each
contact's "Additional details" button.

Inserts go directly via the Supabase REST API (service role key), the same
way scripts/seed-hosted-admin.mjs authenticates.

The CSV is untrusted external data -- it is only ever sent as JSON body
values, never interpolated into SQL or shell strings.

Usage:
    python3 import_contacts.py --csv ../../docs/subscribed_email_audience_export_028a3714bf.csv
        (dry run: sanitizes and reports counts, writes nothing)

    python3 import_contacts.py --csv ../../docs/subscribed_email_audience_export_028a3714bf.csv --execute
        (actually inserts into public.contacts / categories / contact_categories
        on whatever project NEXT_PUBLIC_SUPABASE_URL in .env.local points at)
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

MAX_ATTEMPTS = 5

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

# Columns consumed elsewhere (name, email, phone, created_at, categories) --
# everything else in the CSV that has a value falls through into metadata,
# keyed by its original header.
COLUMNS_NOT_IN_METADATA = {
    "Email Address",
    "SMS Phone Number",
    "First Name",
    "Last Name",
    "Full Name",
    "Category",
    "OPTIN_TIME",
    "CONFIRM_TIME",
}


def load_env_local(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        env[key.strip()] = value.strip()
    return env


def clean_text(value: str | None) -> str:
    if value is None:
        return ""
    return value.replace("\x00", "").strip()


def sanitize_phone(raw: str | None) -> str | None:
    value = clean_text(raw)
    if not value:
        return None
    # Excel/Mailchimp exports prefix phone numbers with a literal apostrophe
    # to force text formatting, e.g. "'+19086440832".
    value = value.lstrip("'\"").strip()
    return value or None


def sanitize_name(first: str | None, last: str | None, full: str | None, email: str) -> tuple[str, bool]:
    first = clean_text(first)
    last = clean_text(last)
    full = clean_text(full)
    if first or last:
        return " ".join(p for p in (first, last) if p), False
    if full:
        return full, False
    # Fallback: no name field at all in the source row. Use the email's
    # local part so the row is still usable in the CRM.
    return email.split("@", 1)[0], True


def parse_timestamp(raw: str | None) -> str | None:
    value = clean_text(raw)
    if not value:
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S"):
        try:
            dt = datetime.strptime(value, fmt)
            return dt.strftime("%Y-%m-%dT%H:%M:%S+00:00")
        except ValueError:
            continue
    return None


def sanitize_categories(raw: str | None) -> list[str]:
    value = clean_text(raw)
    if not value:
        return []
    seen: dict[str, None] = {}
    for part in value.split(","):
        name = part.strip()
        if name:
            seen.setdefault(name, None)
    return list(seen)


def extract_metadata(record: dict) -> dict[str, str] | None:
    metadata = {}
    for column, value in record.items():
        if column is None or column in COLUMNS_NOT_IN_METADATA:
            continue
        # Same Excel/Mailchimp text-formatting artifact as phone numbers --
        # shows up on any column that looks numeric, e.g. LONGITUDE "'-80.14",
        # GMTOFF "'-5".
        cleaned = clean_text(value).lstrip("'\"").strip()
        if cleaned:
            metadata[column] = cleaned
    return metadata or None


def sanitize_rows(csv_path: Path) -> tuple[list[dict], dict[str, int]]:
    stats = {
        "total": 0,
        "skipped_no_email": 0,
        "skipped_bad_email": 0,
        "skipped_duplicate": 0,
        "fallback_names": 0,
        "used_optin_time": 0,
        "used_confirm_time": 0,
        "no_timestamp": 0,
        "rows_with_category": 0,
        "category_assignments": 0,
        "rows_with_metadata": 0,
    }
    seen_emails: set[str] = set()
    rows: list[dict] = []
    distinct_categories: set[str] = set()

    with csv_path.open(newline="", encoding="utf-8", errors="replace") as f:
        reader = csv.DictReader(f)
        for record in reader:
            stats["total"] += 1
            email = clean_text(record.get("Email Address"))
            if not email:
                stats["skipped_no_email"] += 1
                continue
            if not EMAIL_RE.match(email):
                stats["skipped_bad_email"] += 1
                continue
            key = email.lower()
            if key in seen_emails:
                stats["skipped_duplicate"] += 1
                continue
            seen_emails.add(key)

            name, was_fallback = sanitize_name(
                record.get("First Name"), record.get("Last Name"), record.get("Full Name"), email
            )
            if was_fallback:
                stats["fallback_names"] += 1

            phone = sanitize_phone(record.get("SMS Phone Number"))

            created_at = parse_timestamp(record.get("OPTIN_TIME"))
            if created_at:
                stats["used_optin_time"] += 1
            else:
                created_at = parse_timestamp(record.get("CONFIRM_TIME"))
                if created_at:
                    stats["used_confirm_time"] += 1
                else:
                    stats["no_timestamp"] += 1

            categories = sanitize_categories(record.get("Category"))
            if categories:
                stats["rows_with_category"] += 1
                stats["category_assignments"] += len(categories)
                distinct_categories.update(categories)

            metadata = extract_metadata(record)
            if metadata:
                stats["rows_with_metadata"] += 1

            # PostgREST's bulk insert requires every object in the batch to
            # have identical keys, so phone/created_at/metadata are always
            # present (as null when unknown) rather than omitted per-row.
            rows.append(
                {
                    "name": name,
                    "email": email,
                    "phone": phone,
                    "created_at": created_at,
                    "categories": categories,
                    "metadata": metadata,
                }
            )

    stats["distinct_categories"] = len(distinct_categories)
    return rows, stats


def rest_request(
    url: str,
    service_role_key: str,
    path: str,
    body: list[dict] | None = None,
    prefer: str | None = None,
    method: str = "POST",
) -> list[dict] | None:
    headers = {
        "apikey": service_role_key,
        "Authorization": f"Bearer {service_role_key}",
    }
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    if prefer:
        headers["Prefer"] = prefer

    request = urllib.request.Request(url=f"{url}/rest/v1/{path}", data=data, method=method, headers=headers)

    last_error: Exception | None = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                raw = response.read()
            if not raw:
                return None
            return json.loads(raw)
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"HTTP {exc.code} on {path}: {detail}") from exc
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            last_error = exc
            if attempt == MAX_ATTEMPTS:
                break
            wait = 2 ** (attempt - 1)
            print(f"  transient error on {path} (attempt {attempt}/{MAX_ATTEMPTS}): {exc} -- retrying in {wait}s")
            time.sleep(wait)
    raise RuntimeError(f"Giving up on {path} after {MAX_ATTEMPTS} attempts: {last_error}") from last_error


def fetch_all_contacts(url: str, service_role_key: str, page_size: int = 1000) -> dict[str, str]:
    email_to_id: dict[str, str] = {}
    offset = 0
    while True:
        page = rest_request(
            url,
            service_role_key,
            f"contacts?select=id,email&limit={page_size}&offset={offset}&order=email",
            method="GET",
        )
        if not page:
            break
        for row in page:
            email_to_id[row["email"]] = row["id"]
        offset += len(page)
        print(f"  fetched {offset} existing contacts")
        if len(page) < page_size:
            break
    return email_to_id


def upsert_categories(url: str, service_role_key: str, names: set[str]) -> dict[str, str]:
    if not names:
        return {}
    body = [{"name": name} for name in sorted(names)]
    result = rest_request(
        url,
        service_role_key,
        "categories?on_conflict=name",
        body,
        prefer="resolution=merge-duplicates,return=representation",
    )
    return {row["name"]: row["id"] for row in result}


def insert_contacts(
    url: str, service_role_key: str, rows: list[dict], batch_size: int
) -> dict[str, str]:
    email_to_id: dict[str, str] = {}
    inserted = 0
    for start in range(0, len(rows), batch_size):
        batch = rows[start : start + batch_size]
        payload = [
            {
                "name": r["name"],
                "email": r["email"],
                "phone": r["phone"],
                "created_at": r["created_at"],
                "metadata": r["metadata"],
            }
            for r in batch
        ]
        result = rest_request(url, service_role_key, "contacts", payload, prefer="return=representation")
        for created in result:
            email_to_id[created["email"]] = created["id"]
        inserted += len(batch)
        print(f"  inserted {inserted}/{len(rows)} contacts")
    return email_to_id


def link_categories(
    url: str,
    service_role_key: str,
    rows: list[dict],
    email_to_contact_id: dict[str, str],
    name_to_category_id: dict[str, str],
    batch_size: int,
) -> int:
    links = []
    for row in rows:
        contact_id = email_to_contact_id.get(row["email"])
        if not contact_id:
            continue
        for category_name in row["categories"]:
            category_id = name_to_category_id.get(category_name)
            if category_id:
                links.append({"contact_id": contact_id, "category_id": category_id})

    linked = 0
    for start in range(0, len(links), batch_size):
        batch = links[start : start + batch_size]
        rest_request(
            url,
            service_role_key,
            "contact_categories?on_conflict=contact_id,category_id",
            batch,
            prefer="resolution=ignore-duplicates,return=minimal",
        )
        linked += len(batch)
        print(f"  linked {linked}/{len(links)} contact_categories")
    return linked


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", required=True, type=Path)
    parser.add_argument("--env-file", type=Path, default=Path(__file__).parent.parent / ".env.local")
    parser.add_argument("--batch-size", type=int, default=500)
    parser.add_argument("--link-batch-size", type=int, default=2000)
    parser.add_argument("--execute", action="store_true", help="Actually insert. Without this, only reports counts.")
    parser.add_argument(
        "--link-only",
        action="store_true",
        help="Skip (re-)inserting contacts/categories -- fetch existing contacts by email and just "
        "(re-)run the contact_categories linking step. Safe to resume after a partial run, since "
        "contacts has no unique email constraint and re-inserting would duplicate rows.",
    )
    args = parser.parse_args()

    rows, stats = sanitize_rows(args.csv)

    print(f"read {stats['total']} rows from {args.csv}")
    print(f"  skipped (no email):        {stats['skipped_no_email']}")
    print(f"  skipped (malformed email): {stats['skipped_bad_email']}")
    print(f"  skipped (duplicate email): {stats['skipped_duplicate']}")
    print(f"  -> contacts to insert:     {len(rows)}")
    print(f"     name fell back to email prefix: {stats['fallback_names']}")
    print(f"     created_at from OPTIN_TIME:     {stats['used_optin_time']}")
    print(f"     created_at from CONFIRM_TIME:   {stats['used_confirm_time']}")
    print(f"     created_at left as DEFAULT:     {stats['no_timestamp']}")
    print(f"     rows with >=1 category:         {stats['rows_with_category']}")
    print(f"     total category assignments:     {stats['category_assignments']}")
    print(f"     distinct category names:        {stats['distinct_categories']}")
    print(f"     rows with metadata:             {stats['rows_with_metadata']}")

    if not args.execute:
        print("\nDry run only (pass --execute to actually insert). No rows were written.")
        return

    env = load_env_local(args.env_file)
    url = env.get("NEXT_PUBLIC_SUPABASE_URL")
    service_role_key = env.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not service_role_key:
        print("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local", file=sys.stderr)
        sys.exit(1)

    all_category_names = {name for row in rows for name in row["categories"]}
    print(f"\nUpserting {len(all_category_names)} categories into {url} ...")
    name_to_category_id = upsert_categories(url, service_role_key, all_category_names)

    if args.link_only:
        print(f"Fetching existing contacts from {url} (--link-only, not inserting) ...")
        email_to_contact_id = fetch_all_contacts(url, service_role_key)
    else:
        print(f"Inserting {len(rows)} contacts into {url} ...")
        email_to_contact_id = insert_contacts(url, service_role_key, rows, args.batch_size)

    print("Linking contacts to categories ...")
    linked = link_categories(
        url, service_role_key, rows, email_to_contact_id, name_to_category_id, args.link_batch_size
    )

    print(f"done. {len(email_to_contact_id)} contacts, {len(name_to_category_id)} categories, {linked} links.")


if __name__ == "__main__":
    sys.exit(main())
