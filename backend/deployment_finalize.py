"""Apply approved programme contacts and rotate one existing admin account.

Run interactively inside the backend container. The generated password is printed
once to that terminal and is never written into source, logs or an email.
"""
import argparse
import os
import secrets

from pwdlib import PasswordHash
from sqlalchemy import create_engine, text

ADMIN_EMAIL = "cipd@iiitd.ac.in"
HELP_PHONE = "+919217723387"


def configure(conn, previous_email, password):
    admin = conn.execute(text("SELECT user_id,role FROM users WHERE LOWER(email)=LOWER(:email) FOR UPDATE"),
                         {"email": previous_email}).mappings().first()
    if not admin or admin["role"] != "ADMIN":
        raise ValueError("The supplied current administrator account was not found. Nothing changed.")
    duplicate = conn.execute(text("SELECT user_id FROM users WHERE LOWER(email)=:email AND user_id<>:id"),
                             {"email": ADMIN_EMAIL, "id": admin["user_id"]}).first()
    if duplicate:
        raise ValueError("The new login email belongs to another account. Nothing changed.")
    conn.execute(text("""UPDATE users SET full_name='CiPD ADMIN',email=:email,
        phone_number=:phone,password_hash=:password WHERE user_id=:id"""),
        {"id": admin["user_id"], "email": ADMIN_EMAIL, "phone": HELP_PHONE,
         "password": PasswordHash.recommended().hash(password)})
    conn.execute(text("""INSERT INTO portal_settings(settings_id,support_contact_email,support_phone_number)
        VALUES(1,:email,:phone) ON CONFLICT(settings_id) DO UPDATE SET
        support_contact_email=EXCLUDED.support_contact_email,
        support_phone_number=EXCLUDED.support_phone_number"""),
        {"email": ADMIN_EMAIL, "phone": HELP_PHONE})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--current-admin-email", required=True)
    args = parser.parse_args()
    if not os.isatty(0):
        raise SystemExit("Run with docker exec -it so the generated password is visible only in your terminal.")
    password = secrets.token_urlsafe(24)
    with create_engine(os.environ["DATABASE_URL"], hide_parameters=True).begin() as conn:
        configure(conn, args.current_admin_email.strip(), password)
    print("Programme contacts saved. Existing user ID and history retained.")
    print("Administrator name: CiPD ADMIN")
    print("Administrator login: " + ADMIN_EMAIL)
    print("New portal password (save privately): " + password)
    print("This is a portal password, separate from the mailbox password. It is not emailed.")
    print("Set or update the WhatsApp invite in Admin Settings.")


if __name__ == "__main__":
    main()
