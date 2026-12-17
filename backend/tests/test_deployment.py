"""Exercise production initialization in a separate, rolled-back schema."""
import os
import unittest
import uuid
from contextlib import contextmanager

from sqlalchemy import create_engine, text
from deployment_init import initialize


class SenderConfigurationTests(unittest.TestCase):
    def test_sender_switch_pauses_mail_preserves_other_keys_and_removes_old_password(self):
        import importlib.util
        from pathlib import Path
        import tempfile
        spec = importlib.util.spec_from_file_location('sender_config', Path(__file__).parents[2] / 'deploy/configure_sender.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / '.env'
            original = 'JWT_SECRET=test-key\nINSTAGRAM_APP_SECRET=test-instagram-key\nINSTAGRAM_SYNC_ENABLED=true\nEMAIL_DELIVERY_ENABLED=true\nSMTP_FROM=old@gmail.com\nSMTP_USERNAME=old@gmail.com\nSMTP_PASSWORD=old-test-password\n'
            path.write_text(original)
            module.update_sender(path)
            result = path.read_text()
            self.assertIn('JWT_SECRET=test-key\n', result)
            self.assertIn('INSTAGRAM_SYNC_ENABLED=true\n', result)
            self.assertIn('EMAIL_DELIVERY_ENABLED=false\n', result)
            self.assertIn('SMTP_REQUIRED_FROM=cipd.ambassadors@gmail.com\n', result)
            self.assertIn('SMTP_PASSWORD=\n', result)
            self.assertNotIn('old-test-password', result)
            self.assertEqual(next((Path(folder) / 'backups').iterdir()).read_text(), original)
            module.update_sender(path, 'abcd efgh ijkl mnop')
            self.assertIn('SMTP_PASSWORD=abcdefghijklmnop\n', path.read_text())
            before = path.read_text()
            with self.assertRaises(ValueError): module.update_sender(path, 'short')
            self.assertEqual(path.read_text(), before)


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
