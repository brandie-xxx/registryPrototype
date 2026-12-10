"""End-to-end check of the MICT EDMS API.

Runs against a temporary database and exercises every flow the screens use:
sign-in with the second factor, role gates, the register, custody transactions,
intake and despatches, read receipts, the repository and the audit trail.

    python -m tests.test_api      (from backend/, with the venv active)
"""

from __future__ import annotations

import os
import tempfile

os.environ.setdefault("EDMS_DATA_DIR", tempfile.mkdtemp(prefix="edms-test-"))
os.environ.setdefault("EDMS_SHOW_DEMO_CODE", "true")

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import app  # noqa: E402


class Response:
    def __init__(self, status_code: int, body: bytes, headers: dict):
        self.status_code = status_code
        self.content = body
        self.headers = headers

    @property
    def text(self) -> str:
        return self.content.decode("utf-8", "replace")

    def json(self):
        import json

        return json.loads(self.content)


class TestClient:
    """Threaded ASGI driver, standing in for httpx's TestClient."""

    def __init__(self, application):
        self.application = application
        self._stack = None

    def __enter__(self):
        import asyncio

        from contextlib import asynccontextmanager

        self.loop = asyncio.new_event_loop()
        lifespan = app.router.lifespan_context

        class _Ctx:
            def __enter__(inner):
                inner.gen = lifespan(self.application)
                self.loop.run_until_complete(inner.gen.__aenter__())

            def __exit__(inner, *exc):
                self.loop.run_until_complete(inner.gen.__aexit__(*exc))

        self._stack = _Ctx()
        self._stack.__enter__()
        return self

    def __exit__(self, *exc):
        try:
            self._stack.__exit__(*exc)
        finally:
            self.loop.close()

    def request(self, method, path, *, json=None, data=None, files=None, params=None, headers=None):
        import asyncio
        import json as jsonlib
        from urllib.parse import urlencode

        raws, payload = [], b""
        if json is not None:
            payload = jsonlib.dumps(json).encode()
            raws.append((b"content-type", b"application/json"))
        elif files or data:
            boundary = "test-boundary-7d1f"
            parts = []
            for key, value in (data or {}).items():
                parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
            for key, (filename, content, mime) in (files or {}).items():
                parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"; filename="{filename}"\r\nContent-Type: {mime}\r\n\r\n'.encode() + content + b"\r\n")
            payload = b"".join(parts) + f"--{boundary}--\r\n".encode()
            raws.append((b"content-type", f"multipart/form-data; boundary={boundary}".encode()))

        for key, value in (headers or {}).items():
            raws.append((key.lower().encode(), str(value).encode()))
        if payload:
            raws.append((b"content-length", str(len(payload)).encode()))

        query = ("?" + urlencode(params)) if params else ""
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": method.upper(),
            "scheme": "http",
            "path": path,
            "raw_path": path.encode(),
            "query_string": query.lstrip("?").encode(),
            "root_path": "",
            "headers": raws,
            "client": ("127.0.0.1", 51000),
            "server": ("testserver", 80),
            # Deliver file responses as a single path message
            "extensions": {"http.response.pathsend": {}},
        }
        sent = {"body": payload, "more": True}
        result = {}

        async def receive():
            if sent["more"]:
                sent["more"] = False
                return {"type": "http.request", "body": sent["body"], "more_body": False}
            return {"type": "http.disconnect"}

        async def send(message):
            if message["type"] == "http.response.start":
                result["status"] = message["status"]
                result["headers"] = dict(message.get("headers", []))
            elif message["type"] == "http.response.body":
                result["body"] = result.get("body", b"") + message.get("body", b"")
            elif message["type"] == "http.response.pathsend":
                with open(message["path"], "rb") as handle:
                    result["file"] = handle.read()

        async def run():
            await self.application(scope, receive, send)

        self.loop.run_until_complete(run())

        body = result.get("body", b"") or result.get("file", b"")
        return Response(result.get("status", 500), body, result.get("headers", {}))

    def get(self, path, **kw):
        return self.request("GET", path, **kw)

    def post(self, path, **kw):
        return self.request("POST", path, **kw)

    def delete(self, path, **kw):
        return self.request("DELETE", path, **kw)

PASSWORDS = {"registry": "t.moyo@mict.gov.zw", "department": "e.kanyemba@mict.gov.zw", "audit": "r.nyandoro@mict.gov.zw"}

checks: list[str] = []


def check(label: str, condition: bool) -> None:
    checks.append(label)
    if not condition:
        raise AssertionError(f"FAILED: {label}")
    print(f"  ok  {label}")


def sign_in(client: TestClient, role: str) -> dict:
    email = PASSWORDS[role]
    first = client.post("/api/auth/sign-in", json={"email": email, "password": "demo123"})
    assert first.status_code == 200, first.text
    body = first.json()
    assert body["demo_code"], "demo code should be shown in prototype mode"
    wrong = client.post("/api/auth/verify", json={"challenge_id": body["challenge_id"], "code": "000001" if body["demo_code"] != "000001" else "000002"})
    assert wrong.status_code == 400, "a wrong code must be rejected"
    second = client.post("/api/auth/verify", json={"challenge_id": body["challenge_id"], "code": body["demo_code"]})
    assert second.status_code == 200, second.text
    session = second.json()
    reused = client.post("/api/auth/verify", json={"challenge_id": body["challenge_id"], "code": body["demo_code"]})
    assert reused.status_code == 400, "a code must only work once"
    return session


def main() -> None:
    with TestClient(app) as client:  # noqa: SIM117
        print("health")
        health = client.get("/api/health")
        check("health responds", health.status_code == 200 and health.json()["status"] == "ok")

        print("auth")
        bad = client.post("/api/auth/sign-in", json={"email": "nobody@example.com", "password": "x"})
        check("unknown account is refused", bad.status_code == 401)
        registry = sign_in(client, "registry")
        check("registry signs in", registry["user"]["role"] == "registry")
        rh = {"Authorization": f"Bearer {registry['token']}"}
        me = client.get("/api/auth/me", headers=rh)
        check("session resolves", me.status_code == 200 and me.json()["email"] == PASSWORDS["registry"])
        anonymous = client.get("/api/records")
        check("records require a session", anonymous.status_code == 401)

        print("records")
        listing = client.get("/api/records", headers=rh)
        check("register lists seeded records", listing.status_code == 200 and len(listing.json()) >= 6)
        search = client.get("/api/records", params={"q": "broadband"}, headers=rh)
        check("search finds by title", search.status_code == 200 and len(search.json()) == 1)
        created = client.post("/api/records", json={"title": "Spectrum Licensing Review", "category": "Policy", "classification": "Internal", "shelf": "Registry Vault A · Shelf 1"}, headers=rh)
        check("new record registered", created.status_code == 201)
        new_id = created.json()["id"]
        check("register id follows the series", new_id.startswith("MICT-EDMS-2026-") or new_id.startswith("MICT-EDMS-2"))

        print("custody")
        issued = client.post(f"/api/records/{new_id}/issue", json={"entity": "Ministry of Finance", "name": "T. Chikafu", "contact": "t.chikafu@finance.gov.zw", "due": "2026-12-23", "sealed": True}, headers=rh)
        check("folder issued on loan", issued.status_code == 200 and issued.json()["record"]["status"] == "On loan")
        check("issue returns a transaction reference", issued.json()["reference"].startswith("TX-"))
        double = client.post(f"/api/records/{new_id}/issue", json={"entity": "Ministry of Health", "name": "B. Moyo", "due": "2026-12-24"}, headers=rh)
        check("double issue is refused", double.status_code == 409)
        returned = client.post(f"/api/records/{new_id}/return", json={"condition": "Verified intact", "shelf": "Registry Vault A · Shelf 2"}, headers=rh)
        check("return shelved", returned.status_code == 200 and returned.json()["record"]["holder"] is None)
        back_out = client.post(f"/api/records/{new_id}/issue", json={"entity": "Ministry of Health", "name": "A. Ndlovu", "due": "2026-12-30"}, headers=rh)
        flagged = client.post(f"/api/records/{new_id}/return", json={"condition": "Discrepancy", "shelf": "Registry Vault A · Shelf 2"}, headers=rh)
        check("discrepancy holds the folder for audit", back_out.status_code == 200 and flagged.json()["record"]["status"] == "Overdue")
        trail = client.get(f"/api/records/{new_id}/custody", headers=rh)
        check("custody trail records every movement", trail.status_code == 200 and len(trail.json()) >= 4)
        held = client.post(f"/api/records/{new_id}/hold", headers=rh)
        check("discrepancy can be held at the desk", held.status_code == 200 and held.json()["holder"] is None)
        archived = client.post(f"/api/records/{new_id}/archive", headers=rh)
        check("archive closes the record", archived.json()["status"] == "Archived")
        removal = client.delete(f"/api/records/{new_id}", headers=rh)
        check("deletion is only a request", removal.status_code == 204)

        print("intake and despatches")
        despatch = client.post("/api/dispatches", json={"title": "Q4 Departmental Hardware Audit Requirements", "category": "Administrative", "first_step": "Central Computing Services", "summary": "Confirm serial numbers."}, headers=rh)
        check("document despatched", despatch.status_code == 201 and despatch.json()["dispatch"]["state"] == "Dispatched")
        dispatch_id = despatch.json()["dispatch"]["id"]
        linked = client.get(f"/api/records/{despatch.json()['record']['id']}", headers=rh)
        check("despatch creates a linked record", linked.status_code == 200)

        print("department role")
        dept = sign_in(client, "department")
        dh = {"Authorization": f"Bearer {dept['token']}"}
        inbox = client.get("/api/dispatches", headers=dh)
        check(
            "department sees only its own mail",
            inbox.status_code == 200
            and len(inbox.json()) >= 1
            and all(d["to"].startswith("Central Computing Services") for d in inbox.json()),
        )
        receipts = {d["id"]: d for d in inbox.json()}
        target = next((d for d in receipts.values() if d["state"] == "Unread"), None)
        check("an unread dispatch is waiting", target is not None)
        read = client.post(f"/api/dispatches/{target['id']}/read", headers=dh)
        check("read receipt accepted", read.status_code == 200 and read.json()["state"] == "Read")
        confidential = next((d for d in receipts.values() if d["classification"] == "Confidential"), None)
        if confidential:
            denied = client.post(f"/api/dispatches/{confidential['id']}/unlock", headers={**dh, "x-department-pin": "9999"})
            allowed = client.post(f"/api/dispatches/{confidential['id']}/unlock", headers={**dh, "x-department-pin": "1234"})
            check("confidential dispatch needs the right PIN", denied.status_code == 403 and allowed.status_code == 204)
        sent = client.post(
            f"/api/dispatches/{target['id']}/reply",
            json={"text": "Confirmed; the signed schedule is attached to this reply."},
            headers=dh,
        )
        check("department reply is stored", sent.status_code == 204)
        # A department cannot touch another office's mail.
        others = [
            d for d in client.get("/api/dispatches", headers=rh).json()
            if d["to"] != "Central Computing Services (Director)"
        ]
        if others:
            foreign = client.post(f"/api/dispatches/{others[0]['id']}/read", headers=dh)
            check("other offices' mail is out of reach", foreign.status_code == 403)
        can_write = client.post("/api/records", json={"title": "Should not exist"}, headers=dh)
        check("departments cannot register records", can_write.status_code == 403)
        inbox_audit = client.get("/api/audit", headers=dh)
        check("departments cannot read the audit trail", inbox_audit.status_code == 403)

        print("access requests")
        bad_email = client.post(
            "/api/access-requests",
            json={"name": "T. Chikafu", "email": "not-an-email", "department": "Cybersecurity Division", "staff_number": "48120"},
        )
        check("invalid email is refused", bad_email.status_code == 422)
        anonymous_queue = client.get("/api/access-requests")
        check("the queue needs the registry", anonymous_queue.status_code == 401)
        dept_queue = client.get("/api/access-requests", headers=dh)
        check("departments cannot see the queue", dept_queue.status_code == 403)

        submitted = client.post(
            "/api/access-requests",
            json={
                "name": "T. Chikafu",
                "email": "t.chikafu@mict.gov.zw",
                "department": "Cybersecurity Division",
                "staff_number": "48120",
                "reason": "Departmental inbox for the cyber unit",
            },
        )
        check("an officer can request access", submitted.status_code == 201)
        reference = submitted.json()["reference"]
        check("the request carries a reference", reference.startswith("REQ-"))
        again = client.post(
            "/api/access-requests",
            json={"name": "T. Chikafu", "email": "T.Chikafu@mict.gov.zw", "department": "Cybersecurity Division", "staff_number": "48120"},
        )
        check("a repeat request is idempotent", again.status_code == 201 and again.json()["id"] == submitted.json()["id"])
        existing = client.post(
            "/api/access-requests",
            json={"name": "T. F. Moyo", "email": "t.moyo@mict.gov.zw", "department": "Registry & Records Management", "staff_number": "10001"},
        )
        check("an address with an account cannot request another", existing.status_code == 409)

        queue = client.get("/api/access-requests", headers=rh)
        check("the registry sees pending requests", queue.status_code == 200 and any(item["id"] == submitted.json()["id"] for item in queue.json()))
        tally = client.get("/api/access-requests/count", headers=rh)
        check("pending count", tally.status_code == 200 and tally.json()["pending"] >= 1)

        approved = client.post(
            f"/api/access-requests/{submitted.json()['id']}/approve",
            json={"note": "Verified with the Chief Director."},
            headers=rh,
        )
        check("approving issues an account", approved.status_code == 200 and approved.json()["accountCreated"] is True)
        check("the approved request records the decision", approved.json()["request"]["status"] == "Approved" and approved.json()["request"]["decidedBy"] == "T. F. Moyo")
        new_account = client.post("/api/auth/sign-in", json={"email": "t.chikafu@mict.gov.zw", "password": "demo123"})
        check("the new account can sign in", new_account.status_code == 200)
        twice = client.post(
            f"/api/access-requests/{submitted.json()['id']}/decline", headers=rh
        )
        check("a decided request cannot be declined later", twice.status_code == 409)

        declined = client.post(
            "/api/access-requests",
            json={"name": "A. Ncube", "email": "a.ncube@example.com", "department": "Human Resources", "staff_number": "99001", "reason": "Curious"},
        )
        client.post(f"/api/access-requests/{declined.json()['id']}/decline", json={"note": "Not a Ministry address."}, headers=rh)
        declined_view = client.get(
            "/api/access-requests", params={"status": "Declined"}, headers=rh
        )
        check("declines are kept for the record", any(item["id"] == declined.json()["id"] for item in declined_view.json()))

        print("repository")
        plan = client.get("/api/repository/plan", headers=rh)
        check("file plan loads", plan.status_code == 200 and "Ministry Administration" in plan.json()["tree"])
        docs = client.get("/api/repository/documents", params={"category": "Ministry Administration", "folder": "Internal Circulars"}, headers=rh)
        check("documents list", docs.status_code == 200 and len(docs.json()) == 2)
        upload = client.post(
            "/api/repository/documents",
            data={"category": "Ministry Administration", "folder": "Internal Circulars", "title": "Leave Policy — Amendment", "kind": "PDF"},
            files={"file": ("amendment.pdf", b"%PDF-1.4 test", "application/pdf")},
            headers=rh,
        )
        check("document uploaded", upload.status_code == 201 and upload.json()["type"] == "PDF")
        fetched = client.get(f"/api/repository/documents/{upload.json()['id']}/download", headers=rh)
        check("uploaded file downloads", fetched.status_code == 200 and fetched.content.startswith(b"%PDF"))

        print("audit and overview")
        log = client.get("/api/audit", headers=rh)
        actions = {entry["action"] for entry in log.json()}
        check("audit trail captures the session", {"Signed in", "Issued record", "Despatched record"} <= actions)
        audit_user = sign_in(client, "audit")
        ah = {"Authorization": f"Bearer {audit_user['token']}"}
        read_only = client.post("/api/records", json={"title": "Audit cannot write"}, headers=ah)
        check("audit role is read-only", read_only.status_code == 403)
        overview = client.get("/api/overview", headers=ah)
        check("overview tallies", overview.status_code == 200 and overview.json()["totals"]["total"] >= 6)
        logged_out = client.post("/api/auth/sign-out", headers=rh)
        check("sign out", logged_out.status_code == 204)

    print(f"\nAll {len(checks)} checks passed.")


if __name__ == "__main__":
    main()
