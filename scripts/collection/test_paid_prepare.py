from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from paid_prepare import (
    Ledger, check_translation, execute, job_key, pilot_jobs, reserve_cost, translation_job, translation_request,
)


class OfflineLedgerTest(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.path = Path(temporary.name) / "ledger.sqlite"
        self.ledger = Ledger(self.path)
        self.addCleanup(self.ledger.db.close)
        self.facts = {
            "record_id": "test:object", "source": {"header": "Catalog title"}, "attribution": "CC0",
        }
        self.job = translation_job(self.facts, self.facts["record_id"])
        self.key = job_key(self.job)
        self.limit = reserve_cost(self.job[0], self.job[2])

    def test_reservation_blocks_other_calls_and_survives_restart(self):
        self.assertIsNone(self.ledger.reserve(self.key, self.job, self.limit))
        reopened = Ledger(self.path)
        self.addCleanup(reopened.db.close)
        self.assertEqual(reopened.total(), self.limit)
        with patch("paid_prepare.api_key") as credentials:
            with self.assertRaisesRegex(ValueError, "pending"):
                execute(reopened, self.job, self.limit)
            credentials.assert_not_called()
        other = translation_job({**self.facts, "record_id": "test:other"}, "test:other")
        with self.assertRaisesRegex(ValueError, "authorized ceiling"):
            reopened.reserve(job_key(other), other, self.limit)

    def test_settlement_charges_reported_usage_and_replays_without_credentials(self):
        self.ledger.reserve(self.key, self.job, self.limit)
        self.ledger.track(self.key, "test-request")
        self.ledger.settle(self.key, "responses", {"input_tokens": 10, "output_tokens": 5}, "test-response", {"value": 1})
        self.assertEqual(self.ledger.total(), 3500)
        with patch("paid_prepare.api_key") as credentials:
            self.assertEqual(execute(self.ledger, self.job, self.limit), {"value": 1})
            credentials.assert_not_called()

    def test_unusable_output_is_charged_and_cannot_resubmit(self):
        self.ledger.reserve(self.key, self.job, self.limit)
        self.ledger.settle(self.key, "responses", {"input_tokens": 10, "output_tokens": 5}, "test-response", None)
        self.assertEqual(self.ledger.total(), 3500)
        with self.assertRaisesRegex(ValueError, "rejected"):
            self.ledger.reserve(self.key, self.job, self.limit)
        self.assertEqual(self.ledger.db.execute("SELECT count(*) FROM operations").fetchone()[0], 1)


    def test_pilot_repair_preserves_pending_attempt_and_uses_a_new_hash_after_settlement(self):
        label = self.facts["record_id"]
        legacy = ("responses", label, translation_request(self.facts, strict_values=False), self.facts)
        key = job_key(legacy)
        self.ledger.reserve(key, legacy, self.limit)
        candidate = {"records": [{"source_key": label}]}
        with patch("paid_prepare.PILOT", (label,)), patch("paid_prepare.job_facts", return_value=self.facts):
            self.assertEqual(pilot_jobs(candidate, self.ledger), [legacy])
            self.ledger.settle(key, "responses", {"input_tokens": 10, "output_tokens": 5}, "test-response", None)
            corrected, = pilot_jobs(candidate, self.ledger)
            self.assertNotEqual(job_key(corrected), key)
            schema = corrected[2]["text"]["format"]["schema"]["properties"]
            self.assertEqual(schema["record_id"]["enum"], [label])
            self.assertEqual(schema["attribution"]["enum"], ["CC0"])

    def test_presentation_contract_requires_three_locales_and_supplied_evidence(self):
        presentation = {"title": "Title", "summary": "Summary", "date": "Date", "alt": "Alt",
                        "evidence": ["header"]}
        output = {"record_id": self.facts["record_id"], "attribution": self.facts["attribution"],
                  "presentations": {locale: dict(presentation) for locale in ("en", "it", "pt-br")}}
        self.assertEqual(check_translation(self.facts, output), output)
        output["presentations"]["it"]["evidence"] = ["unsupported"]
        with self.assertRaisesRegex(ValueError, "outside the submitted source"):
            check_translation(self.facts, output)
        del output["presentations"]["pt-br"]
        with self.assertRaisesRegex(ValueError, "exactly the required locales"):
            check_translation(self.facts, output)


if __name__ == "__main__":
    unittest.main()
