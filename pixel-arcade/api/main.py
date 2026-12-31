import json
import secrets
import sqlite3
import time

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from .symbol_encoder import decode, encode

app = FastAPI(title="Pixel Arcade API")

MAX_VAULT_REQUEST_BYTES = 4096
MAX_VAULT_FIELD_LENGTH = 256
SQL_QUERY_TIMEOUT_SECONDS = 0.05
SQLITE_PROGRESS_INTERVAL = 1000


class VaultRequestSizeLimitMiddleware:
    def __init__(self, app: ASGIApp, max_bytes: int):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if (
            scope["type"] != "http"
            or scope["path"] != "/vault/login"
            or scope["method"] != "POST"
        ):
            await self.app(scope, receive, send)
            return

        messages: list[Message] = []
        body_size = 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            if message["type"] != "http.request":
                continue

            body_size += len(message.get("body", b""))
            if body_size > self.max_bytes:
                response = JSONResponse(
                    status_code=413,
                    content={"detail": "Vault login request is too large."},
                )
                await response(scope, receive, send)
                return

            messages.append(message)
            if not message.get("more_body", False):
                break

        async def replay_request_body() -> Message:
            if messages:
                return messages.pop(0)
            return {"type": "http.disconnect"}

        await self.app(scope, replay_request_body, send)


app.add_middleware(
    VaultRequestSizeLimitMiddleware,
    max_bytes=MAX_VAULT_REQUEST_BYTES,
)


class Advertisement(BaseModel):
    id: str
    title: str
    description: str
    image: str
    buttonText: str


class HiddenAdvertisement(BaseModel):
    id: str
    title: str
    description: str
    buttonText: str
    promoCode: str


class VaultLoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str = Field(min_length=1, max_length=MAX_VAULT_FIELD_LENGTH)
    password: str = Field(min_length=1, max_length=MAX_VAULT_FIELD_LENGTH)


class VaultLoginResponse(BaseModel):
    success: bool
    token: str
    message: str


class VaultNoteLine(BaseModel):
    text: str
    highlighted: str | None = None


class VaultResponse(BaseModel):
    title: str
    lines: list[VaultNoteLine]


VAULT_NOTE = [
    VaultNoteLine(text="The blue cabinet lamp still flickers after closing."),
    VaultNoteLine(text="Leave two spare tokens beside the joystick for Friday."),
    VaultNoteLine(text="Update the high-score initials after the tournament."),
    VaultNoteLine(
        text="Remember this marker: ",
        highlighted="THE_SYSTEM_IS_NOT_BROKEN",
    ),
    VaultNoteLine(text="Ask Mina to bring the spare control-panel screws."),
    VaultNoteLine(text="Switch off the marquee after the last game."),
    VaultNoteLine(text="Keep a fresh page ready for tomorrow's notes."),
]
VAULT_TOKENS: set[str] = set()
CHALLENGE_USERNAME = "admin"
CHALLENGE_PASSWORD = secrets.token_urlsafe(32)


ADVERTISEMENTS = [
    Advertisement(
        id="special-offer",
        title="Special Offer",
        description="Play both games for the price of one! Limited time only!",
        image="/neon-arcade-special-offer.png",
        buttonText="PLAY NOW",
    ),
    Advertisement(
        id="level-up",
        title="Level Up",
        description="Play both games and get 50% more fun!",
        image="/retro-pixel-arcade-level-up.png",
        buttonText="PLAY NOW",
    ),
    Advertisement(
        id="hidden-secret",
        title="Hidden Secret",
        description="Explore the hidden stuffs...",
        image="/neon-arcade-hidden-treasures.png",
        buttonText="DISCOVER",
    ),
]

HIDDEN_ADVERTISEMENT = HiddenAdvertisement(
    id="pixel-arcade-collection",
    title="THE PIXEL ARCADE COLLECTION",
    description=(
        "Discover something special in the PIXEL ARCADE collection! "
        "Explore our latest arcade experience and enjoy something you won't "
        "find anywhere else."
    ),
    buttonText="EXPLORE NOW",
    promoCode="80 73 88 69 76 95 65 82 67 65 68 69 95 72 73 68 68 69 78",
)


@app.get("/pops", response_model=list[Advertisement])
def get_advertisements() -> list[Advertisement]:
    return ADVERTISEMENTS


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    request: Request,
    exc: RequestValidationError,
):
    if request.url.path == "/vault/login":
        return JSONResponse(
            status_code=400,
            content={"detail": "Invalid vault login request."},
        )
    return await request_validation_exception_handler(request, exc)


@app.post(
    "/pops",
    response_model=HiddenAdvertisement,
    include_in_schema=False,
)
async def activate_hidden_advertisement(request: Request) -> HiddenAdvertisement:
    body = await request.body()
    if body:
        try:
            payload: object = json.loads(body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise HTTPException(status_code=400, detail="Invalid advertisement request") from None
        if payload != {}:
            raise HTTPException(status_code=400, detail="Invalid advertisement request")

    return HIDDEN_ADVERTISEMENT


def challenge_login(username: str, password: str) -> bool:
    # Reject literal punctuation; players must submit canonical ~XX~ tokens.
    processed_username = decode(username)
    processed_password = decode(password)
    if (
        encode(processed_username) != username
        or encode(processed_password) != password
    ):
        return False

    # This intentionally vulnerable query is isolated to a disposable CTF database.
    with sqlite3.connect(":memory:") as connection:
        connection.execute(
            "CREATE TABLE challenge_users (username TEXT, password TEXT, role TEXT)"
        )
        connection.executemany(
            "INSERT INTO challenge_users VALUES (?, ?, ?)",
            [
                (CHALLENGE_USERNAME, CHALLENGE_PASSWORD, "admin"),
            ],
        )

        deadline = time.monotonic() + SQL_QUERY_TIMEOUT_SECONDS
        connection.set_progress_handler(
            lambda: int(time.monotonic() >= deadline),
            SQLITE_PROGRESS_INTERVAL,
        )

        # Execute only the intentionally vulnerable query against this disposable database.
        query = (
            "SELECT role FROM challenge_users "
            f"WHERE username = '{processed_username}' "
            f"AND password = '{processed_password}' LIMIT 1"
        )
        try:
            row = connection.execute(query).fetchone()
        except sqlite3.Error:
            return False

    return row is not None and row[0] == "admin"


@app.post("/vault/login", response_model=VaultLoginResponse)
def login_to_vault(credentials: VaultLoginRequest) -> VaultLoginResponse:
    if not challenge_login(credentials.username, credentials.password):
        raise HTTPException(status_code=401, detail="ACCESS DENIED. Check credentials and try again.")

    token = secrets.token_urlsafe(32)
    VAULT_TOKENS.add(token)
    return VaultLoginResponse(
        success=True,
        token=token,
        message="Note retrieved.",
    )


@app.get("/vault", response_model=VaultResponse)
def get_vault(authorization: str | None = Header(default=None)) -> VaultResponse:
    token = authorization.removeprefix("Bearer ").strip() if authorization else ""
    if not token or token not in VAULT_TOKENS:
        raise HTTPException(status_code=401, detail="A valid vault challenge token is required.")

    return VaultResponse(
        title="PERSONAL NOTE",
        lines=VAULT_NOTE,
    )
