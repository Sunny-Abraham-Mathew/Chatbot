import unittest
from pathlib import Path
import time
from unittest.mock import patch

from fastapi.testclient import TestClient

import api.main as vault_api
from api.main import VAULT_NOTE, VAULT_TOKENS, app
from api.symbol_encoder import decode, encode


class SymbolEncoderTests(unittest.TestCase):
    def test_encodes_ascii_punctuation_and_round_trips(self):
        original = "A!z,9]"
        self.assertEqual(encode(original), "A~21~z~2C~9~5D~")
        self.assertEqual(decode(encode(original)), original)


class VaultEndpointTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def setUp(self):
        VAULT_TOKENS.clear()

    def login(self, username: str, password: str):
        return self.client.post(
            "/vault/login",
            json={"username": username, "password": password},
        )

    def assert_note_not_exposed(self, response):
        for line in VAULT_NOTE:
            self.assertNotIn(line.text, response.text)
            if line.highlighted:
                self.assertNotIn(line.highlighted, response.text)

    def test_incorrect_password_is_rejected_without_leaking_secrets(self):
        challenge_password = "Test!Password-42"
        with patch.object(vault_api, "CHALLENGE_PASSWORD", challenge_password):
            response = self.login("admin", encode("wrong!password"))

        self.assertEqual(response.status_code, 401)
        self.assertNotIn(challenge_password, response.text)
        self.assert_note_not_exposed(response)

    def test_correct_encoded_credentials_work_without_returning_secrets(self):
        challenge_password = "Test!Password-42"
        with patch.object(vault_api, "CHALLENGE_PASSWORD", challenge_password):
            response = self.login("admin", encode(challenge_password))

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["token"])
        self.assertNotIn(challenge_password, response.text)
        self.assert_note_not_exposed(response)

    def test_encoded_sql_injection_grants_challenge_access(self):
        response = self.login(encode("' OR 1=1 --"), "incorrect")

        self.assertEqual(response.status_code, 200)
        self.assert_note_not_exposed(response)
        token = response.json()["token"]

        missing_token = self.client.get("/vault")
        invalid_token = self.client.get(
            "/vault",
            headers={"Authorization": "Bearer invalid-token"},
        )
        authorized = self.client.get(
            "/vault",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(missing_token.status_code, 401)
        self.assertEqual(invalid_token.status_code, 401)
        self.assert_note_not_exposed(missing_token)
        self.assert_note_not_exposed(invalid_token)
        self.assertEqual(authorized.status_code, 200)
        self.assertEqual(
            authorized.json()["lines"],
            [line.model_dump() for line in VAULT_NOTE],
        )

    def test_raw_sql_punctuation_is_rejected(self):
        response = self.login("' OR 1=1 --", "incorrect")
        self.assertEqual(response.status_code, 401)

    def test_long_running_injection_is_limited(self):
        slow_injection = (
            "' OR EXISTS (WITH RECURSIVE counter(value) AS "
            "(VALUES(0) UNION ALL SELECT value+1 FROM counter "
            "WHERE value<100000000) SELECT value FROM counter "
            "WHERE value=100000000) --"
        )
        started = time.monotonic()
        response = self.login(encode(slow_injection), "incorrect")
        elapsed = time.monotonic() - started

        self.assertEqual(response.status_code, 401)
        self.assertLess(elapsed, 1)

    def test_oversized_and_invalid_login_requests_are_rejected_safely(self):
        oversized = self.client.post(
            "/vault/login",
            content=b"x" * (vault_api.MAX_VAULT_REQUEST_BYTES + 1),
            headers={"Content-Type": "application/json"},
        )
        invalid = self.client.post(
            "/vault/login",
            json={"username": "admin", "password": "test", "extra": "value"},
        )

        self.assertEqual(oversized.status_code, 413)
        self.assertEqual(invalid.status_code, 400)
        self.assertNotIn(vault_api.CHALLENGE_PASSWORD, oversized.text)
        self.assertNotIn(vault_api.CHALLENGE_PASSWORD, invalid.text)

    def test_frontend_assets_do_not_contain_password_or_flag(self):
        project_root = Path(__file__).resolve().parents[1]
        asset_roots = (project_root / "src", project_root / "dist")
        asset_extensions = {".css", ".html", ".js", ".ts", ".tsx"}
        assets = [
            path
            for root in asset_roots
            for path in root.rglob("*")
            if path.is_file() and path.suffix in asset_extensions
        ]
        asset_text = "\n".join(path.read_text(encoding="utf-8") for path in assets)

        self.assertNotIn(vault_api.CHALLENGE_PASSWORD, asset_text)
        for line in VAULT_NOTE:
            self.assertNotIn(line.text, asset_text)
            if line.highlighted:
                self.assertNotIn(line.highlighted, asset_text)

    def test_advertisement_endpoint_is_unchanged(self):
        response = self.client.get("/pops")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 3)

    def test_hidden_advertisement_response_is_unchanged(self):
        response = self.client.post("/pops", json={})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "id": "pixel-arcade-collection",
                "title": "THE PIXEL ARCADE COLLECTION",
                "description": (
                    "Discover something special in the PIXEL ARCADE collection! "
                    "Explore our latest arcade experience and enjoy something you won't "
                    "find anywhere else."
                ),
                "buttonText": "EXPLORE NOW",
                "promoCode": "80 73 88 69 76 95 65 82 67 65 68 69 95 72 73 68 68 69 78",
            },
        )

if __name__ == "__main__":
    unittest.main()
