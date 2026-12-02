"""Create the first administrator interactively, without a default password."""
import getpass
import os

from email_validator import validate_email
from pwdlib import PasswordHash
from sqlalchemy import create_engine, text


def main():
    name = input("Administrator full name: ").strip()
    email = validate_email(input("Administrator email: ").strip(), check_deliverability=False).normalized
    password = getpass.getpass("New password (at least 12 characters): ")
    confirmation = getpass.getpass("Confirm password: ")
    if not name or len(name) > 100 or len(email) > 150 or len(password) < 12 or password != confirmation:
        raise ValueError("Check name, email and matching passwords (minimum 12 characters).")
    engine = create_engine(os.environ["DATABASE_URL"], hide_parameters=True)
    with engine.begin() as conn:
        conn.execute(text("""
            INSERT INTO users(full_name,email,role,password_hash)
            VALUES (:name,:email,'ADMIN',:password)
        """), {"name": name, "email": email, "password": PasswordHash.recommended().hash(password)})
    print("Administrator created. Sign in with the email and password you entered.")


if __name__ == "__main__":
    main()
