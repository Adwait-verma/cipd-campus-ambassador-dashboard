"""Prepare the approved Workspace sender without exposing credentials.

Automatic delivery stays disabled until check_email.py and an inbox test pass.
"""
import argparse
import getpass
import os
from pathlib import Path
import re
from datetime import datetime, timezone

SENDER = "cipd.ambassadors@gmail.com"


def update_sender(path, app_password=None):
    path = Path(path)
    original = path.read_text(encoding="utf-8")
    existing = {}
    for line in original.splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            existing[key.strip()] = value.strip().strip('"').strip("'")
    updates = dict(EMAIL_DELIVERY_ENABLED="false", SMTP_FROM=SENDER,
        SMTP_REQUIRED_FROM=SENDER, SMTP_USERNAME=SENDER, SMTP_HOST="smtp.gmail.com",
        SMTP_PORT="587", SMTP_USE_TLS="true")
    if existing.get("SMTP_USERNAME") != SENDER or existing.get("SMTP_FROM") != SENDER:
        updates["SMTP_PASSWORD"] = ""
    if app_password is not None:
        app_password = re.sub(r"\s", "", app_password)
        if not re.fullmatch(r"[a-zA-Z0-9]{16}", app_password):
            raise ValueError("Enter the generated 16-character Google app password, not the mailbox login password.")
        updates["SMTP_PASSWORD"] = app_password
    if not existing.get("EMAIL_AUTOSEND_AFTER"):
        updates["EMAIL_AUTOSEND_AFTER"] = datetime.now(timezone.utc).isoformat()
    result, written = [], set()
    for line in original.splitlines():
        key = line.split("=", 1)[0].strip() if "=" in line else ""
        if key in updates and not line.lstrip().startswith("#"):
            if key not in written:
                result.append(f"{key}={updates[key]}")
                written.add(key)
        else:
            result.append(line)
    result.extend(f"{key}={value}" for key, value in updates.items() if key not in written)
    backup_dir = path.parent / "backups"
    backup_dir.mkdir(exist_ok=True)
    backup_dir.chmod(0o700)
    backup = backup_dir / ("env-before-sender-" + datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S-%f"))
    with backup.open("xb") as out:
        backup.chmod(0o600)
        out.write(original.encode())
    temporary = path.with_name(path.name + ".sender-update.tmp")
    try:
        with temporary.open("x", encoding="utf-8", newline="\n") as out:
            temporary.chmod(0o600)
            out.write("\n".join(result) + "\n")
        os.replace(temporary, path)
    finally:
        if temporary.exists(): temporary.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--set-password", action="store_true")
    args = parser.parse_args()
    password = getpass.getpass(f"App password for {SENDER} (hidden): ") if args.set_password else None
    update_sender(Path(__file__).resolve().parent / ".env", password)
    print("Approved sender configured. Automatic email is paused. Private settings were backed up.")
    print("Reload the backend, test SMTP and delivery to the sender inbox, then enable delivery.")


if __name__ == "__main__":
    main()
