import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from notifications import (
    automatic_email_cutoff,
    campaign_email_body,
    deliver_pending,
    email_ready,
    missing_email_settings,
    monthly_email_body,
    queue_broadcast,
    queue_campaign_notifications,
    queue_password_changed_email,
    queue_password_reset_email,
    queue_welcome_email,
)


class Result:
    def __init__(self, row=None, rows=None):
        self.row = row
        self.rows = rows or []

    def fetchone(self):
        return self.row

    def fetchall(self):
        return self.rows

    def scalar(self):
        return self.row


class Connection:
    def __init__(self, recipients=None):
        self.recipients = recipients or []
        self.messages = []

    def execute(self, query, params=None):
        sql = str(query)
        if 'SELECT EXISTS(SELECT 1 FROM ambassadors' in sql:
            return Result(row=False)
        if "INSERT INTO email_broadcasts" in sql:
            return SimpleNamespace(scalar_one=lambda: 9)
        if "SELECT user_id, full_name FROM users" in sql:
            rows = self.recipients
            if params and params.get("recipient_user_id") is not None:
                rows = [row for row in rows if row.user_id == params["recipient_user_id"]]
            return Result(rows=rows)
        if "INSERT INTO email_outbox" in sql:
            self.messages.append(params)
            return Result(row=(len(self.messages),))
        raise AssertionError(f"Unexpected query: {sql}")


class NotificationTests(unittest.TestCase):
    def test_approved_sender_blocks_other_mailboxes_before_any_smtp_or_queue_access(self):
        with patch.dict(os.environ, {'EMAIL_DELIVERY_ENABLED':'true', 'SMTP_HOST':'smtp.gmail.com',
            'SMTP_FROM':'old-sender@gmail.com', 'SMTP_REQUIRED_FROM':'cipd.ambassadors@gmail.com',
            'SMTP_USERNAME':'cipd.ambassadors@gmail.com', 'SMTP_PASSWORD':'test-only'}):
            engine = MagicMock()
            with patch('notifications.smtplib.SMTP') as smtp:
                self.assertFalse(email_ready())
                self.assertFalse(deliver_pending(engine)['configured'])
                smtp.assert_not_called()
                engine.begin.assert_not_called()
        with patch.dict(os.environ, {'EMAIL_DELIVERY_ENABLED':'true', 'SMTP_HOST':'smtp.gmail.com',
            'SMTP_FROM':'cipd.ambassadors@gmail.com', 'SMTP_REQUIRED_FROM':'cipd.ambassadors@gmail.com',
            'SMTP_USERNAME':'cipd.ambassadors@gmail.com', 'SMTP_PASSWORD':'test-only'}):
            self.assertTrue(email_ready())

    def test_welcome_without_invite(self):
        conn = Connection()
        self.assertTrue(queue_welcome_email(conn, 1, "Test Ambassador", None))
        body = conn.messages[0]["body"]
        self.assertIn("Connect your Instagram Business or Creator account", body)
        self.assertIn("Submit the direct URL", body)
        self.assertIn("/ambassador/guide", body)
        self.assertIn("Tester invites", body)
        self.assertIn("approved content in Google Drive", body)
        self.assertNotIn("WHATSAPP GROUP", body)

    def test_welcome_with_invite(self):
        conn = Connection()
        invite = "https://chat.whatsapp.com/TestInvite"
        self.assertTrue(queue_welcome_email(conn, 1, "Test Ambassador", invite))
        self.assertIn(invite, conn.messages[0]["body"])
        self.assertIn("OFFICIAL WHATSAPP GROUP", conn.messages[0]["body"])

    def test_campaign_template_for_every_recipient(self):
        class Recipient:
            def __init__(self, user_id, full_name):
                self.user_id = user_id
                self.full_name = full_name

        conn = Connection([Recipient(1, "One"), Recipient(2, "Two")])
        campaign = {
            "campaign_id": 42,
            "title": "Demo Campaign",
            "start_date": "2026-09-17",
            "end_date": "2026-09-30",
            "target_url": "https://example.org/post",
            "mandatory_hashtag": "#Demo",
            "description": "Use the official creative.",
        }
        self.assertEqual(queue_campaign_notifications(conn, campaign), 2)
        self.assertEqual([m["user_id"] for m in conn.messages], [1, 2])
        for message in conn.messages:
            self.assertIn(campaign["target_url"], message["body"])
            self.assertIn(campaign["description"], message["body"])
            self.assertIn("Submit the direct URL", message["body"])
            self.assertIn("/ambassador/campaigns/42", message["body"])
            self.assertEqual(message["campaign_id"], 42)

    def test_campaign_template_preserves_brief_and_hashtag(self):
        body = campaign_email_body("Student", {
            "campaign_id": 42,
            "title": "Demo Campaign",
            "start_date": "2026-09-17",
            "end_date": "2026-09-30",
            "target_url": "https://example.org/official",
            "mandatory_hashtag": "#CiPD",
            "description": "Use the approved artwork.",
        })
        self.assertIn("https://example.org/official", body)
        self.assertIn("#CiPD", body)
        self.assertIn("Use the approved artwork.", body)

    def test_broadcast_can_target_one_ambassador(self):
        recipients = [
            SimpleNamespace(user_id=1, full_name="One"),
            SimpleNamespace(user_id=2, full_name="Two"),
        ]
        conn = Connection(recipients)
        self.assertEqual(queue_broadcast(conn, "Subject", "Update", None, 2), 1)
        self.assertEqual(conn.messages[0]["user_id"], 2)

    def test_password_reset_templates_are_single_request_messages(self):
        conn = Connection()
        reset_url = "http://localhost:3000/reset-password?token=test-token"
        self.assertTrue(queue_password_reset_email(conn, 4, "Student", 11, reset_url))
        self.assertIn(reset_url, conn.messages[0]["body"])
        self.assertIn("expires in 30 minutes", conn.messages[0]["body"])
        self.assertEqual(conn.messages[0]["reset_request_id"], 11)

        self.assertTrue(queue_password_changed_email(conn, 4, "Student", 11))
        self.assertIn("changed successfully", conn.messages[1]["body"])

    def test_monthly_template_shows_verified_metrics_and_normalized_benchmark(self):
        row = {
            "full_name": "Student",
            "reach": 1200,
            "engagements": 45,
            "verified_posts": 2,
            "normalized_score": 87.5,
            "percentile_rank": 90,
            "star_rating": 5,
            "current_rank": 2,
            "platform_metrics": [{
                "platform": "instagram", "reach": 1200, "likes": 30,
                "comments": 10, "shares": 3, "saves": 2, "verified_posts": 2,
            }],
        }
        body = monthly_email_body(row, "August 2026", "1. Leader: normalized score 95.00")
        self.assertIn("Total reach: 1,200", body)
        self.assertIn("Instagram: 1,200 reach", body)
        self.assertIn("Rank: #2", body)
        self.assertNotIn("star", body.lower())
        self.assertIn("1. Leader: normalized score 95.00", body)
        self.assertIn("not raw reach", body)

    def test_monthly_template_handles_unranked_ambassador(self):
        row = {
            "full_name": "New Student", "reach": 0, "engagements": 0,
            "verified_posts": 0, "normalized_score": None,
            "platform_metrics": [],
        }
        body = monthly_email_body(row, "August 2026", "No rankings yet.")
        self.assertIn("Not ranked yet", body)
        self.assertNotIn("Rank: #None", body)

    def test_mail_requires_delivery_switch_and_smtp(self):
        with patch.dict(os.environ, {
            "EMAIL_DELIVERY_ENABLED": "false",
            "SMTP_HOST": "mail.example.org",
            "SMTP_FROM": "portal@example.org",
            "SMTP_USERNAME": "",
        }):
            self.assertFalse(email_ready())
        with patch.dict(os.environ, {
            "EMAIL_DELIVERY_ENABLED": "true",
            "SMTP_HOST": "",
            "SMTP_FROM": "",
            "SMTP_USERNAME": "",
        }):
            self.assertFalse(email_ready())
            self.assertEqual(missing_email_settings(), ["SMTP_HOST", "SMTP_FROM"])

    def check_delivery(self, kind, sender, password):
        engine = MagicMock()
        write_connection = engine.begin.return_value.__enter__.return_value
        read_connection = engine.connect.return_value.__enter__.return_value
        claim = MagicMock()
        claim.fetchall.return_value = [SimpleNamespace(
            message_id=1,
            user_id=7,
            subject="Welcome to CiPD",
            kind=kind,
            body="Your onboarding guide",
        )]
        write_connection.execute.side_effect = [claim, MagicMock()]
        recipient = MagicMock()
        recipient.scalar.return_value = "ambassador@example.org"
        membership = MagicMock()
        membership.scalar.return_value = False
        read_connection.execute.side_effect = [recipient, membership]
        config = {
            "EMAIL_DELIVERY_ENABLED": "true",
            "SMTP_HOST": "smtp.gmail.com",
            "SMTP_PORT": "587",
            "SMTP_USERNAME": "cipd.ambassadors@gmail.com",
            "SMTP_PASSWORD": "test-only-password",
            "SMTP_FROM": "cipd.ambassadors@gmail.com",
            "SMTP_USE_TLS": "true",
            "EMAIL_AUTOSEND_AFTER": "2026-09-18T14:21:35+05:30",
        }
        with patch.dict(os.environ, config), patch("notifications.smtplib.SMTP") as smtp_class:
            result = deliver_pending(engine)

        self.assertEqual(result["sent"], 1)
        smtp = smtp_class.return_value.__enter__.return_value
        smtp.starttls.assert_called_once()
        smtp.login.assert_called_once_with(sender, password)
        message = smtp.send_message.call_args.args[0]
        self.assertEqual(message["From"].addresses[0].addr_spec, sender)
        self.assertEqual(message["From"].addresses[0].display_name, "CiPD Campus Ambassador Programme")
        self.assertIsNotNone(message["Date"].datetime)
        self.assertRegex(message["Message-ID"], r"^<[^<>]+@cipd\.iiitd\.ac\.in>$")
        for content_type in ("plain", "html") if kind != "BROADCAST" else ("plain",):
            body = message.get_body(preferencelist=(content_type,)).get_content()
            self.assertEqual("Please do not reply" in body, kind != "BROADCAST")
        self.assertEqual(message["To"], "ambassador@example.org")
        claim_parameters = write_connection.execute.call_args_list[0].args[1]
        self.assertIsNotNone(claim_parameters["cutoff"].tzinfo)

    def test_outgoing_sender_and_footer_by_message_kind(self):
        for kind in ("WELCOME", "CAMPAIGN", "MONTHLY_REPORT", "PASSWORD_RESET", "BROADCAST"):
            with self.subTest(kind=kind):
                self.check_delivery(kind, "cipd.ambassadors@gmail.com", "test-only-password")

    def test_automatic_cutoff_requires_timezone(self):
        with patch.dict(os.environ, {"EMAIL_AUTOSEND_AFTER": "2026-09-18T14:21:35"}):
            with self.assertRaises(ValueError):
                automatic_email_cutoff()


if __name__ == "__main__":
    unittest.main()
