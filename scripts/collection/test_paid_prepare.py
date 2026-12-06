import hashlib
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Event
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from paid_prepare import (
    DIMENSIONS, EMBEDDING_MODEL, DispatchGate, DispatchStopped, Ledger, check_translation, decode_output, execute,
    grouped_embedding_jobs, job_key, provider_error, reserve_cost, run_translations, translation_job,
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

    def test_expansion_stops_after_clustered_uncertain_requests(self):
        ledger = Ledger(self.path.parent / "preparation-ledger.sqlite")
        self.addCleanup(ledger.db.close)
        jobs = [translation_job({**self.facts, "record_id": f"test:{index}"}, f"test:{index}")
                for index in range(3)]
        def transport(_request, dispatch):
            dispatch(lambda: None)
            raise URLError("test transport failure")

        with patch("paid_prepare.api_key", return_value="sk-test"), patch("paid_prepare.open_attempt", transport):
            with self.assertRaisesRegex(ValueError, "await reconciliation"):
                run_translations(ledger, jobs, self.limit * 10, 1, continue_with_pending=True)
        rows = ledger.db.execute("SELECT label, state FROM operations ORDER BY label").fetchall()
        self.assertEqual([tuple(row) for row in rows], [("test:0", "pending"), ("test:1", "pending")])

    def test_financial_failure_blocks_queued_and_later_stages_but_preserves_inflight_result(self):
        for endpoint in ("responses", "embeddings"):
            with self.subTest(endpoint=endpoint):
                ledger = Ledger(self.path.parent / f"{endpoint}.sqlite")
                self.addCleanup(ledger.db.close)
                sent = []
                inflight, blocked = Event(), Event()
                jobs = []
                for index in range(4):
                    label = f"test:{index}"
                    if endpoint == "responses":
                        jobs.append(translation_job({**self.facts, "record_id": label}, label))
                    else:
                        jobs.append((endpoint, label, {"model": EMBEDDING_MODEL, "input": label}, None))

                def transport(request, dispatch):
                    submitted = json.loads(request.data)["input"]
                    label = json.loads(submitted)["record_id"] if endpoint == "responses" else submitted
                    if label == "test:1":
                        self.assertTrue(inflight.wait(5))
                    if label == "test:2":
                        self.assertTrue(blocked.wait(5))
                    dispatch(lambda: sent.append(label))
                    if label == "test:1":
                        body = b'{"error":{"code":"api_key_spend_limit_exceeded"}}'
                        raise HTTPError(request.full_url, 429, "Hard limit", {"x-request-id": "req-refused"}, io.BytesIO(body))
                    inflight.set()
                    self.assertTrue(blocked.wait(5))
                    presentation = {"title": "Title", "summary": "Summary", "date": "Date", "alt": "Alt",
                                    "evidence": ["header"]}
                    output = {"record_id": label, "attribution": "CC0",
                              "presentations": {locale: presentation for locale in ("en", "it", "pt-br")}}
                    result = {"status": "completed", "usage": {"input_tokens": 30, "output_tokens": 10},
                              "output": [{"type": "message", "content": [{"type": "output_text", "text": json.dumps(output)}]}]}
                    if endpoint == "embeddings":
                        result = {"model": EMBEDDING_MODEL, "usage": {"prompt_tokens": 30},
                                  "data": [{"index": 0, "embedding": [1.0] * DIMENSIONS}]}
                    response = io.BytesIO(json.dumps(result).encode())
                    response.headers = {"x-request-id": "req-completed"}
                    return response

                original_record = Ledger.record_failure

                def record_failure(connection, *args):
                    original_record(connection, *args)
                    blocked.set()

                with patch("paid_prepare.api_key", return_value="sk-test"), patch("paid_prepare.open_attempt", transport), \
                        patch.object(Ledger, "record_failure", record_failure):
                    with self.assertRaisesRegex(DispatchStopped, "api_key_spend_limit_exceeded"):
                        run_translations(ledger, jobs, self.limit * 10, 3, continue_with_pending=True)
                self.assertEqual(sent, ["test:0", "test:1"])
                self.assertEqual(ledger.state(job_key(jobs[0])), "completed")
                self.assertIsNone(ledger.state(job_key(jobs[1])))
                next_stage = ("embeddings", "next", {"model": EMBEDDING_MODEL, "input": "next"}, None)
                with self.assertRaisesRegex(DispatchStopped, "paused"):
                    ledger.reserve(job_key(next_stage), next_stage, self.limit * 10)
                self.assertEqual(ledger.total(), 8000 if endpoint == "responses" else 3900)
                self.assertEqual(ledger.db.execute("SELECT count(*) FROM operations").fetchone()[0], 2)

    def test_reconciliation_matches_request_and_keeps_original_attempt(self):
        self.ledger.reserve(self.key, self.job, self.limit)
        self.ledger.track(self.key, "req-offline")
        with self.assertRaisesRegex(ValueError, "recorded request ID"):
            self.ledger.reconcile_attempt(self.key, "req-other", 0, {"source": "test"})
        self.assertEqual(self.ledger.total(), self.limit)
        with self.ledger.db:
            self.ledger.reconcile_attempt(self.key, "req-offline", 0, {"source": "documented pre-inference rejection"})
        self.assertEqual(self.ledger.total(), 0)
        self.ledger.reserve(self.key, self.job, self.limit)
        self.assertEqual(self.ledger.total(), self.limit)
        rows = self.ledger.db.execute("SELECT key, reserved, provider_id FROM operations ORDER BY rowid").fetchall()
        self.assertEqual(tuple(rows[0]), (self.key, self.limit, "req-offline"))
        self.assertNotEqual(rows[1]["key"], self.key)

    def test_one_replacement_retains_parent_hold_and_preserves_completed_output(self):
        self.ledger.reserve(self.key, self.job, self.limit)
        endpoint, label, request, context = self.job
        replacement = endpoint, label, {**request, "max_output_tokens": 720}, context
        key = job_key(replacement)
        self.ledger.authorize_replacements([(self.key, key)], "test authorization")
        self.assertEqual(self.ledger.total(), self.limit)
        self.assertEqual(self.ledger.effective_key(self.key), key)
        self.assertIsNone(self.ledger.state(self.key))
        self.ledger.reserve(key, replacement, self.limit * 3)
        self.assertEqual(self.ledger.total(), self.limit + reserve_cost(replacement[0], replacement[2]))
        with self.assertRaisesRegex(ValueError, "cannot receive another replacement"):
            self.ledger.authorize_replacements([(key, "third")], "test authorization")
        self.ledger.settle(key, "responses", {"input_tokens": 20, "output_tokens": 10}, "completed", {"label": "ready"})
        self.assertEqual(self.ledger.cached(self.key, self.job[1]), {"label": "ready"})
        self.assertEqual(self.ledger.total(), self.limit + 7000)
        rows = self.ledger.db.execute("SELECT key, state FROM operations ORDER BY rowid").fetchall()
        self.assertEqual([tuple(row) for row in rows], [(self.key, "pending"), (key, "completed")])

    def test_financial_signal_during_reservation_never_sends_the_request(self):
        gate = DispatchGate()
        reserve = self.ledger.reserve

        def reserve_while_blocking(*args):
            reserve(*args)
            gate.block("Provider financial block detected.")

        with patch.object(self.ledger, "reserve", reserve_while_blocking):
            with self.assertRaisesRegex(DispatchStopped, "financial block"):
                gate.send(self.ledger, self.key, self.job, self.limit, lambda: self.fail("Request was sent"))
        self.assertEqual(self.ledger.total(), 0)
        evidence = self.ledger.db.execute("SELECT evidence FROM reconciliations").fetchone()[0]
        self.assertEqual(json.loads(evidence)["outcome"], "not_dispatched")

    def test_financial_and_rate_limit_responses_are_distinct(self):
        for code in ("api_key_spend_limit_exceeded", "project_spend_limit_exceeded",
                     "organization_spend_limit_exceeded"):
            self.assertEqual(provider_error(429, {"error": {"code": code}}), (code, True, True))
        self.assertEqual(provider_error(429, {"error": {"code": "rate_limit_exceeded"}}),
                         ("rate_limit_exceeded", False, False))
        self.assertEqual(provider_error(429, {"error": {"type": "insufficient_quota"}}),
                         ("insufficient_quota", True, False))
        self.assertEqual(provider_error(429, None), (None, False, False))
        self.assertEqual(provider_error(403, None), (None, True, False))
        self.assertEqual(provider_error(401, {"error": {"code": "invalid_api_key"}}), ("invalid_api_key", True, True))


    def test_pilot_sublimit_includes_settled_earlier_rounds(self):
        label = self.facts["record_id"]
        with patch("paid_prepare.PILOT", (label,)):
            self.ledger.reserve(self.key, self.job, self.limit)
            self.ledger.settle(self.key, "responses", {"input_tokens": 0, "output_tokens": 39999}, "first", None)
            corrected = translation_job({**self.facts, "display_date": "Date not established"}, label)
            with self.assertRaisesRegex(ValueError, "cumulative pilot sublimit"):
                self.ledger.reserve(job_key(corrected), corrected, 600_000_000)

    def test_corrected_pilot_payload_is_locked_to_scoped_entities(self):
        self.facts["source"] = {
            "replica": {"entity": "specimen", "role": "object nature", "value": "replica"},
            "inventor": {"entity": "referent", "role": "developer", "value": "Catalog name"},
        }
        _, _, body, _ = translation_job(self.facts, self.facts["record_id"])
        self.assertIn("Never transfer makers", body["instructions"])
        schema = body["text"]["format"]["schema"]["properties"]
        self.assertEqual(schema["record_id"]["enum"], [self.facts["record_id"]])
        self.assertEqual(schema["presentations"]["properties"]["en"]["properties"]["evidence"]["items"]["enum"],
                         ["replica", "inventor"])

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


class GroupedEmbeddingsTest(unittest.TestCase):
    def test_hash_association_and_index_validation(self):
        texts = ["First complete catalog record.", "Second complete catalog record."]
        hashes = [hashlib.sha256(text.encode()).hexdigest() for text in texts]
        candidate = {"records": [{"revision": {"original_text": text, "text_sha256": key}}
                                 for text, key in zip(texts, hashes, strict=True)], "vectors": {}}
        job, = grouped_embedding_jobs(candidate)
        self.assertEqual(job[2]["input"], texts)
        self.assertEqual(job[3], hashes)
        first, second = [1.0] * DIMENSIONS, [0.5] * DIMENSIONS
        result = {"model": EMBEDDING_MODEL, "data": [{"index": 1, "embedding": second},
                                                    {"index": 0, "embedding": first}]}
        self.assertEqual(decode_output("embeddings", result, hashes), dict(zip(hashes, [first, second], strict=True)))
        result["data"][0]["index"] = 0
        with self.assertRaisesRegex(ValueError, "indices"):
            decode_output("embeddings", result, hashes)


if __name__ == "__main__":
    unittest.main()
