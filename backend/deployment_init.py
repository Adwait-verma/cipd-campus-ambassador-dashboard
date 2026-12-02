"""Initialize only a new ambassador database; never seed demo users.

Existing untracked databases require an explicit migration review rather than
assuming they belong to this application. All changes run in one transaction.
"""
import hashlib
import os
from pathlib import Path

from sqlalchemy import create_engine, text

ROOT = Path(__file__).resolve().parent
SEED_MARKER = "INSERT INTO users (full_name, email, role) VALUES"


def production_schema():
    source = (ROOT / "schema.sql").read_text(encoding="utf-8")
    schema, marker, seeds = source.partition(SEED_MARKER)
    if not marker or "CREATE " in seeds.upper() or "ALTER " in seeds.upper():
        raise RuntimeError("Unexpected schema seed section; review production initialization.")
    return schema


def initialize(engine):
    migrations = sorted((ROOT / "migrations").glob("*.sql"))
    with engine.begin() as conn:
        conn.execute(text("SELECT pg_advisory_xact_lock(729306120)"))
        tracked = conn.execute(text("SELECT to_regclass('deployment_migrations')")).scalar()
        if not tracked:
            existing = conn.execute(text("""
                SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema=current_schema() AND table_type='BASE TABLE'
            """)).scalar()
            if existing:
                raise RuntimeError("Database is not empty and has no deployment history. Stop and review; no changes applied.")
            conn.exec_driver_sql(production_schema())
            conn.exec_driver_sql("""
                CREATE TABLE deployment_migrations (
                    name TEXT PRIMARY KEY, sha256 CHAR(64) NOT NULL,
                    applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)
            # schema.sql is the complete current schema, including these upgrades.
            for migration in migrations:
                conn.execute(text("INSERT INTO deployment_migrations(name,sha256) VALUES (:name,:sha)"),
                             {"name": migration.name, "sha": hashlib.sha256(migration.read_bytes()).hexdigest()})
            print("Initialized empty ambassador database without demo users.")
        else:
            history = dict(conn.execute(text("SELECT name,sha256 FROM deployment_migrations")).all())
            for migration in migrations:
                digest = hashlib.sha256(migration.read_bytes()).hexdigest()
                if migration.name in history:
                    if history[migration.name] != digest:
                        raise RuntimeError(f"Previously applied migration changed: {migration.name}")
                    continue
                conn.exec_driver_sql(migration.read_text(encoding="utf-8"))
                conn.execute(text("INSERT INTO deployment_migrations(name,sha256) VALUES (:name,:sha)"),
                             {"name": migration.name, "sha": digest})
            print("Ambassador database migrations checked.")


if __name__ == "__main__":
    initialize(create_engine(os.environ["DATABASE_URL"], hide_parameters=True))
