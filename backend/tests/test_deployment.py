"""Exercise production initialization in a separate, rolled-back schema."""
import os
import unittest
import uuid
from contextlib import contextmanager

from sqlalchemy import create_engine, text
from deployment_init import initialize


@unittest.skipUnless(os.getenv('CIPD_TEST_DATABASE_URL'), 'Requires an explicit test database')
class DeploymentTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(os.environ['CIPD_TEST_DATABASE_URL'])
        self.conn = self.engine.connect()
        self.transaction = self.conn.begin()
        name = 'test_deploy_' + uuid.uuid4().hex
        self.conn.exec_driver_sql(f'CREATE SCHEMA "{name}"')
        self.conn.exec_driver_sql(f'SET LOCAL search_path TO "{name}"')
        connection = self.conn

        class Engine:
            @contextmanager
            def begin(self):
                with connection.begin_nested():
                    yield connection

        self.target = Engine()

    def tearDown(self):
        self.transaction.rollback()
        self.conn.close()
        self.engine.dispose()

    def test_fresh_database_has_no_demo_users_and_restarts_without_data_loss(self):
        initialize(self.target)
        self.assertEqual(self.conn.execute(text('SELECT COUNT(*) FROM users')).scalar(), 0)
        self.conn.execute(text("INSERT INTO users(full_name,email,role) VALUES ('Real Admin','admin@example.org','ADMIN')"))
        initialize(self.target)
        self.assertEqual(self.conn.execute(text('SELECT COUNT(*) FROM users')).scalar(), 1)
        self.assertGreater(self.conn.execute(text('SELECT COUNT(*) FROM deployment_migrations')).scalar(), 0)

    def test_existing_untracked_database_is_left_untouched(self):
        self.conn.exec_driver_sql('CREATE TABLE existing_site_data (id INT)')
        with self.assertRaisesRegex(RuntimeError, 'not empty'):
            initialize(self.target)
        self.assertIsNone(self.conn.execute(text("SELECT to_regclass('users')")).scalar())
        self.assertIsNotNone(self.conn.execute(text("SELECT to_regclass('existing_site_data')")).scalar())

    def test_changed_migration_is_rejected(self):
        initialize(self.target)
        self.conn.execute(text("UPDATE deployment_migrations SET sha256=:sha"), {'sha': '0' * 64})
        with self.assertRaisesRegex(RuntimeError, 'Previously applied migration changed'):
            initialize(self.target)
