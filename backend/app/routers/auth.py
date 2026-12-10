"""Sign-in with a second factor, and the session endpoints."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, status

from ..config import get_settings
from ..db import connection, new_id, now_iso
from ..deps import get_current_user, log_event
from ..schemas import Challenge, SessionOut, SignInRequest, UserOut, VerifyRequest
from ..security import (
    hash_code,
    issue_token,
    new_code,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _to_iso(moment: datetime) -> str:
    return moment.astimezone(UTC).isoformat(timespec="seconds")


@router.post("/sign-in", response_model=Challenge)
def sign_in(payload: SignInRequest, request: Request) -> Challenge:
    settings = get_settings()
    with connection() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE lower(email) = ?", (payload.email.lower(),)
        ).fetchone()

        if not user or not verify_password(payload.password, user["password_hash"]):
            log_event(
                None,
                "Sign-in attempt",
                "Registry terminal",
                request,
                outcome="Blocked",
                actor=payload.email,
                role="—",
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="That email and password do not match an active account.",
            )

        code = new_code()
        challenge_id = new_id()
        expires = datetime.now(UTC) + timedelta(seconds=settings.otp_ttl_seconds)
        conn.execute(
            """
            INSERT INTO challenges (id, user_id, code_hash, expires_at, used, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (challenge_id, user["id"], hash_code(code), _to_iso(expires), now_iso()),
        )

    return Challenge(
        challenge_id=challenge_id,
        email=user["email"],
        expires_in=settings.otp_ttl_seconds,
        demo_code=code if settings.show_demo_code else None,
    )


@router.post("/verify", response_model=SessionOut)
def verify(payload: VerifyRequest, request: Request) -> SessionOut:
    now = datetime.now(UTC)
    with connection() as conn:
        challenge = conn.execute(
            "SELECT * FROM challenges WHERE id = ?", (payload.challenge_id,)
        ).fetchone()
        if not challenge or challenge["used"]:
            raise HTTPException(status_code=400, detail="This sign-in has expired. Start again.")
        if datetime.fromisoformat(challenge["expires_at"]) < now:
            raise HTTPException(status_code=400, detail="The code has expired. Start again.")
        if challenge["code_hash"] != hash_code(payload.code):
            log_event(
                None,
                "Verification failed",
                "Registry terminal",
                request,
                outcome="Blocked",
            )
            raise HTTPException(status_code=400, detail="That code did not match.")

        conn.execute("UPDATE challenges SET used = 1 WHERE id = ?", (challenge["id"],))
        user = conn.execute(
            "SELECT * FROM users WHERE id = ?", (challenge["user_id"],)
        ).fetchone()
        conn.execute("UPDATE users SET online = 1 WHERE id = ?", (user["id"],))

    token, expires_in = issue_token(user["id"], user["role"])
    log_event(
        {
            "name": user["name"],
            "title": user["title"],
            "role": user["role"],
        },
        "Signed in",
        "Registry terminal",
        request,
    )
    return SessionOut(
        token=token,
        expires_in=expires_in,
        user=UserOut(
            id=user["id"],
            name=user["name"],
            title=user["title"],
            role=user["role"],
            department=user["department"],
            email=user["email"],
            initials=user["initials"],
            online=True,
        ),
    )


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(get_current_user)) -> UserOut:
    return UserOut(**user)


@router.post("/sign-out", status_code=204)
def sign_out(request: Request, user: dict = Depends(get_current_user)) -> None:
    with connection() as conn:
        conn.execute("UPDATE users SET online = 0 WHERE id = ?", (user["id"],))
    log_event(user, "Signed out", "Registry terminal", request)
