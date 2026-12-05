import os
import re
import gzip
import json
import time
import hmac
import asyncio
import hashlib
import zipfile
import shutil
import threading
from collections import deque
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Optional
from urllib.parse import urlsplit

import jwt
import psutil
from fastapi import (
    FastAPI, HTTPException, Depends, WebSocket, WebSocketDisconnect,
    UploadFile, File, Query, Request,
)
from fastapi.responses import (
    FileResponse,
    PlainTextResponse,
    RedirectResponse,
    Response,
    StreamingResponse,
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from mcstatus import JavaServer

# =====================================================================
# Configuration
# =====================================================================

load_dotenv()

JWT_SECRET = os.getenv("PANEL_JWT_SECRET", "change-this")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7
PANEL_USER = os.getenv("PANEL_USER", "admin")
PANEL_PASS = os.getenv("PANEL_PASS", "admin")
MC_DIR = Path(os.getenv("MC_DIR", "/minecraft"))
MC_SCREEN = os.getenv("MC_SCREEN", "mc")
MC_JAR = os.getenv("MC_JAR", "server.jar")
MC_ADDR = os.getenv("MC_ADDR", "178.17.3.31:25565")
# Address players type in the client; port omitted when it is the default.
MC_PUBLIC_ADDRESS = os.getenv("MC_PUBLIC_ADDRESS") or (MC_ADDR[: -len(":25565")] if MC_ADDR.endswith(":25565") else MC_ADDR)
MC_JAVA = os.getenv("MC_JAVA", "java")
MC_JAVA_ARGS = os.getenv("MC_JAVA_ARGS", "-Xms6G -Xmx8G")
MC_VERSION = os.getenv("PANEL_MC_VERSION", "26.2")
MC_PORT = int(os.getenv("MC_PORT", "25565"))
PANEL_DATA_DIR = Path(os.getenv("PANEL_DATA_DIR", "/srv/panel"))

# Stop the server automatically after this many minutes with nobody online,
# so it does not sit idle holding 8G of RAM. 0 disables the watcher.
IDLE_STOP_MINUTES = int(os.getenv("IDLE_STOP_MINUTES", "60"))

SCHEDULE_FILE = PANEL_DATA_DIR / "schedule.json"
MAX_UPLOAD_BYTES = 300 * 1024 * 1024  # 300 MB

app = FastAPI(title="Minecraft Server Control Panel API")

# CORS: the panel UI is served from sebthe.dev (GitHub Pages).
# localhost entries allow local testing against the live API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://sebthe.dev",
        "https://www.sebthe.dev",
        "http://localhost:3000",
        "http://localhost:4321",
        "http://localhost:8080",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

security = HTTPBearer()

# =====================================================================
# Models
# =====================================================================

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    token: str

class ServerStatus(BaseModel):
    online: bool
    players: Optional[dict] = None
    port: int = MC_PORT
    # How long the server has had zero players, and why it last stopped. The
    # Discord bot reads these so it can say "stopped automatically" instead of
    # a bare "offline". Both are None when they do not apply.
    idleSeconds: Optional[int] = None
    lastStopReason: Optional[str] = None

class GenericResponse(BaseModel):
    ok: bool
    message: Optional[str] = None

class ModAction(BaseModel):
    file: str

class CommandRequest(BaseModel):
    command: str

class PlayerAction(BaseModel):
    name: str
    reason: Optional[str] = None

class PropertiesUpdate(BaseModel):
    properties: dict

class ModInstall(BaseModel):
    url: str
    filename: str

class ScheduleUpdate(BaseModel):
    enabled: bool
    time: str
    retention: int

# =====================================================================
# Auth helpers
# =====================================================================

def create_token(username: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    payload = {"sub": username, "exp": expiration}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> Optional[str]:
    """Return the username for a valid token, else None."""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("sub")
    except jwt.PyJWTError:
        return None

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    username = decode_token(credentials.credentials)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    return username

# Simple in-memory login rate limiter (single uvicorn worker).
_login_attempts: dict = {}

def check_login_rate_limit(request: Request) -> None:
    forwarded = request.headers.get("x-forwarded-for", "")
    ip = forwarded.split(",")[0].strip() if forwarded else (
        request.client.host if request.client else "unknown"
    )
    now = time.monotonic()
    attempts = [t for t in _login_attempts.get(ip, []) if now - t < 60]
    if len(attempts) >= 5:
        _login_attempts[ip] = attempts
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again in a minute.")
    attempts.append(now)
    _login_attempts[ip] = attempts
    if len(_login_attempts) > 1000:  # bound memory
        _login_attempts.clear()
        _login_attempts[ip] = attempts

# =====================================================================
# Path-safety helpers
# =====================================================================

SAFE_NAME_RE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9 ._+\[\]()-]{0,127}$')

def safe_name(name: str, suffix: Optional[str] = None) -> str:
    """Reject anything that is not a plain file name in the expected format."""
    if not name or Path(name).name != name or not SAFE_NAME_RE.match(name):
        raise HTTPException(status_code=400, detail="Invalid file name")
    if suffix and not name.endswith(suffix):
        raise HTTPException(status_code=400, detail=f"File name must end with {suffix}")
    return name

def resolve_in(directory: Path, name: str) -> Path:
    """Resolve directory/name and require the result to stay inside directory."""
    resolved = (directory / name).resolve()
    if resolved.parent != directory.resolve():
        raise HTTPException(status_code=400, detail="Invalid file name")
    return resolved

def validate_zip_members(zip_ref: zipfile.ZipFile, dest: Path) -> None:
    """Reject archives whose members would escape dest (zip-slip)."""
    dest_resolved = dest.resolve()
    for member in zip_ref.infolist():
        name = member.filename
        if name.startswith("/") or ".." in Path(name).parts:
            raise HTTPException(status_code=400, detail="Backup archive contains unsafe paths")
        if not (dest / name).resolve().is_relative_to(dest_resolved):
            raise HTTPException(status_code=400, detail="Backup archive contains unsafe paths")

# =====================================================================
# Server process helpers (all async — never block the event loop)
# =====================================================================

async def is_port_open() -> bool:
    try:
        _, writer = await asyncio.wait_for(
            asyncio.open_connection("127.0.0.1", MC_PORT), timeout=1.0
        )
        writer.close()
        try:
            await writer.wait_closed()
        except Exception:
            pass
        return True
    except Exception:
        return False

async def is_screen_running() -> bool:
    try:
        proc = await asyncio.create_subprocess_exec(
            "screen", "-list",
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        out, _ = await proc.communicate()
        text = out.decode(errors="replace")
        # screen -list lines look like "\t12345.mc\t(Detached)" — match the
        # session name exactly, not as a substring.
        return re.search(rf'\.{re.escape(MC_SCREEN)}[\s(]', text) is not None
    except Exception:
        return False

async def get_player_count() -> Optional[dict]:
    try:
        server = await JavaServer.async_lookup(MC_ADDR)
        status = await asyncio.wait_for(server.async_status(), timeout=5)
        return {"online": status.players.online, "max": status.players.max}
    except Exception:
        return None

# Why the server last stopped, and when it went empty. Module-level because the
# idle watcher, the stop endpoint and /server/status all need to see them.
last_stop_reason: Optional[str] = None
idle_since: Optional[float] = None

def current_idle_seconds() -> Optional[int]:
    """Seconds the server has had zero players, or None when it is not idle."""
    if idle_since is None:
        return None
    return int(time.monotonic() - idle_since)

async def start_server() -> bool:
    if await is_port_open():
        return True
    try:
        # Built entirely from server-side config — no request data reaches this.
        launch = f"cd {MC_DIR} && exec {MC_JAVA} {MC_JAVA_ARGS} -jar {MC_JAR} nogui"
        proc = await asyncio.create_subprocess_exec(
            "/usr/bin/screen", "-S", MC_SCREEN, "-dm", "bash", "-lc", launch
        )
        await proc.wait()

        for _ in range(90):
            await asyncio.sleep(1)
            if await is_port_open():
                return True
        return False
    except Exception as e:
        print(f"Error starting server: {e}")
        return False

# How long a clean "stop" may take to save the world and exit on its own.
STOP_SAVE_TIMEOUT = 180

def _java_pattern() -> str:
    # Anchored on the java binary: the SCREEN wrapper's command line also
    # contains "java ... -jar server.jar" and must not count as the server.
    return f"^{re.escape(MC_JAVA)} .*-jar {re.escape(MC_JAR)}"

async def is_java_running() -> bool:
    proc = await asyncio.create_subprocess_exec(
        "pgrep", "-f", _java_pattern(), stdout=asyncio.subprocess.DEVNULL
    )
    return await proc.wait() == 0

async def wait_for_java_exit(timeout: float) -> bool:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if not await is_java_running():
            return True
        await asyncio.sleep(1)
    return not await is_java_running()

async def signal_java(signal_name: str) -> None:
    proc = await asyncio.create_subprocess_exec(
        "pkill", f"-{signal_name}", "-f", _java_pattern()
    )
    await proc.wait()

async def stop_server(reason: str = "manual") -> bool:
    global last_stop_reason
    if not await is_port_open() and not await is_java_running():
        return True
    try:
        await send_console_raw("stop")

        # Minecraft closes the game port at the START of shutdown and only
        # then saves chunks, so wait for the JVM itself to exit. Killing the
        # screen session once the port closed used to cut saves short.
        if not await wait_for_java_exit(STOP_SAVE_TIMEOUT):
            print(f"Server did not exit within {STOP_SAVE_TIMEOUT}s of 'stop'; sending SIGTERM")
            # SIGTERM still runs Minecraft's shutdown hook, which saves.
            await signal_java("TERM")
            if not await wait_for_java_exit(60):
                print("Server ignored SIGTERM; sending SIGKILL")
                await signal_java("KILL")
                await wait_for_java_exit(10)

        # Normally already gone: java was the screen session's only process.
        if await is_screen_running():
            proc = await asyncio.create_subprocess_exec(
                "screen", "-S", MC_SCREEN, "-X", "quit"
            )
            await proc.wait()

        stopped = not await is_java_running() and not await is_port_open()
        if stopped:
            last_stop_reason = reason
        return stopped
    except Exception as e:
        print(f"Error stopping server: {e}")
        return False

async def send_console_raw(command: str) -> None:
    """Inject a command into the server console via screen. Caller sanitizes."""
    proc = await asyncio.create_subprocess_exec(
        "screen", "-S", MC_SCREEN, "-X", "stuff", command + "\n"
    )
    rc = await proc.wait()
    if rc != 0:
        raise HTTPException(status_code=500, detail="Failed to send command to server console")

async def require_console() -> None:
    if not await is_screen_running():
        raise HTTPException(status_code=409, detail="Server is not running")

PLAYER_NAME_RE = re.compile(r'^[A-Za-z0-9_]{1,16}$')

def valid_player_name(name: str) -> str:
    """Strict allowlist — this is the console-injection guard."""
    if not PLAYER_NAME_RE.match(name):
        raise HTTPException(status_code=400, detail="Invalid player name")
    return name

def clean_reason(reason: Optional[str]) -> Optional[str]:
    if not reason:
        return None
    cleaned = "".join(c for c in reason if 32 <= ord(c) < 127).strip()[:100]
    return cleaned or None

# =====================================================================
# Backup helpers + scheduler
# =====================================================================

backup_lock = asyncio.Lock()

# Set when the panel starts shutting down. The backup zip runs in a worker
# thread that asyncio cannot cancel, and interpreter exit waits for it, so a
# restart mid-backup used to hang until systemd's SIGKILL (90s) and leave a
# half-written .part behind. The zip loop checks this between files.
shutdown_requested = threading.Event()

class BackupAborted(Exception):
    """The panel is shutting down: the backup was abandoned, not failed."""

DEFAULT_SCHEDULE = {
    "enabled": False,
    "time": "03:30",
    "retention": 7,
    "lastRunDate": None,
    "lastRunAt": None,
    "lastRunResult": None,
}

def load_schedule() -> dict:
    try:
        data = json.loads(SCHEDULE_FILE.read_text())
        return {**DEFAULT_SCHEDULE, **data}
    except Exception:
        return dict(DEFAULT_SCHEDULE)

def save_schedule(config: dict) -> None:
    tmp = SCHEDULE_FILE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(config, indent=2))
    os.replace(tmp, SCHEDULE_FILE)

def build_backup_zip(dest: Path) -> None:
    """Zip world dirs + server.properties. Runs in a thread."""
    tmp = Path(str(dest) + ".part")
    try:
        with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zf:
            for dirname in ("world", "world_nether", "world_the_end"):
                d = MC_DIR / dirname
                if not d.is_dir():
                    continue
                for path in sorted(d.rglob("*")):
                    if shutdown_requested.is_set():
                        raise BackupAborted("panel is shutting down")
                    if path.is_file():
                        zf.write(path, path.relative_to(MC_DIR))
            props = MC_DIR / "server.properties"
            if props.is_file():
                zf.write(props, "server.properties")
        os.replace(tmp, dest)
    except BaseException:
        tmp.unlink(missing_ok=True)
        raise

def log_position() -> int:
    """Current end offset of latest.log, for wait_for_log."""
    log_file = MC_DIR / "logs" / "latest.log"
    try:
        return log_file.stat().st_size
    except OSError:
        return 0

async def wait_for_log(pattern: str, timeout: float, start_pos: int) -> bool:
    """Wait until latest.log grows a line containing pattern. True if seen."""
    log_file = MC_DIR / "logs" / "latest.log"
    deadline = time.monotonic() + timeout
    pos = start_pos
    while time.monotonic() < deadline:
        await asyncio.sleep(1)
        try:
            size = log_file.stat().st_size
            if size < pos:
                pos = 0  # log rotated mid-wait
            if size > pos:
                with open(log_file, "r", errors="replace") as f:
                    f.seek(pos)
                    data = f.read()
                    pos = f.tell()
                if pattern in data:
                    return True
        except OSError:
            pass
    return False

async def perform_backup(prefix: str = "") -> str:
    """Shared by manual create and the scheduler.

    Runs LIVE when the server is up: suspend chunk saving (save-off), flush
    everything in memory to disk (save-all flush), zip the world while writes
    are paused, then resume saving. Players stay connected throughout —
    stopping the server here used to kick overnight AFK players at 03:30.
    With the server down it simply zips the files.
    """
    if backup_lock.locked():
        raise HTTPException(status_code=409, detail="Backup already in progress")
    async with backup_lock:
        world_dir = MC_DIR / "world"
        if not world_dir.exists():
            raise HTTPException(status_code=404, detail="World directory not found")

        backup_dir = MC_DIR / "backups"
        backup_dir.mkdir(exist_ok=True)

        timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        backup_name = f"{prefix}{timestamp}.zip"
        backup_path = backup_dir / backup_name

        live = await is_screen_running() and await is_port_open()
        # The try starts before save-off: if the flush wait below is cancelled
        # (panel shutdown) the finally must still turn saving back on, or the
        # server keeps running with world saving disabled.
        try:
            if live:
                pos = log_position()
                await send_console_raw("save-off")
                await send_console_raw("save-all flush")
                # The flush is done when the server logs "Saved the game". On the
                # slow disk this can take a while; zip only after it (or after a
                # generous timeout — a crash-consistent zip is still a backup).
                flushed = await wait_for_log("Saved the game", timeout=120, start_pos=pos)
                if not flushed:
                    print("WARNING: save-all flush not confirmed within 120s, zipping anyway")
            await asyncio.to_thread(build_backup_zip, backup_path)
        finally:
            if live:
                try:
                    await send_console_raw("save-on")
                except Exception as e:
                    print(f"WARNING: could not re-enable saving after backup: {e}")
        return backup_name

def prune_auto_backups(retention: int) -> None:
    backup_dir = MC_DIR / "backups"
    auto = sorted(backup_dir.glob("auto_*.zip"), key=lambda p: p.name, reverse=True)
    for old in auto[max(retention, 1):]:
        old.unlink(missing_ok=True)

async def backup_scheduler() -> None:
    """Daily scheduled backup. One attempt per day (success or failure)."""
    while True:
        try:
            await asyncio.sleep(30)
            config = load_schedule()
            if not config.get("enabled"):
                continue
            now = datetime.now()
            today = now.strftime("%Y-%m-%d")
            if config.get("lastRunDate") == today:
                continue
            try:
                hour, minute = (int(x) for x in config["time"].split(":"))
            except Exception:
                continue
            if now < now.replace(hour=hour, minute=minute, second=0, microsecond=0):
                continue

            try:
                name = await perform_backup(prefix="auto_")
                result = f"ok: {name}"
                prune_auto_backups(int(config.get("retention", 7)))
            except BackupAborted:
                # Shutting down. Leave lastRunDate alone so the next panel
                # process retries today's backup ~30s after it starts.
                return
            except Exception as e:
                detail = getattr(e, "detail", None) or str(e)
                result = f"failed: {detail}"

            config = load_schedule()
            config.update({
                "lastRunDate": today,
                "lastRunAt": datetime.now().isoformat(timespec="seconds"),
                "lastRunResult": result,
            })
            save_schedule(config)
        except asyncio.CancelledError:
            raise
        except Exception as e:
            print(f"Scheduler error: {e}")

async def idle_stop_watcher() -> None:
    """
    Stop the server once it has had nobody online for IDLE_STOP_MINUTES.

    Lives here rather than in the Discord bot so the auto-stop keeps working
    whether or not the bot is running.
    """
    global idle_since

    if IDLE_STOP_MINUTES <= 0:
        return  # disabled

    idle_limit_seconds = IDLE_STOP_MINUTES * 60

    while True:
        try:
            await asyncio.sleep(60)

            if backup_lock.locked():
                # A backup stops and restarts the server. Without this guard the
                # watcher could stop it moments after the backup brought it back.
                continue

            if not await is_port_open():
                idle_since = None
                continue

            players = await get_player_count()
            if players is None:
                # Port is open but the status query gave nothing — the JVM is
                # still booting, or the query blipped. Unknown is not zero, so
                # do not let it count toward a shutdown.
                continue

            if players["online"] > 0:
                idle_since = None
                continue

            if idle_since is None:
                idle_since = time.monotonic()
                continue

            if current_idle_seconds() < idle_limit_seconds:
                continue

            print(f"No players for {IDLE_STOP_MINUTES} min — stopping the server")
            await stop_server(reason="idle")
            idle_since = None
        except asyncio.CancelledError:
            raise
        except Exception as e:
            print(f"Idle watcher error: {e}")

METRICS_SAMPLE_SECONDS = 60
metrics_history: deque = deque(maxlen=24 * 60)  # 24 h at 1/min

def _cpu_busy_total() -> tuple[float, float]:
    """
    Cumulative (busy, total) CPU time, mirroring psutil's cpu_percent math.

    Computing our own delta from cpu_times() means the sampler does not reset
    the global psutil.cpu_percent(interval=None) baseline that /system/metrics
    relies on.
    """
    t = psutil.cpu_times()
    total = sum(t)
    # guest time is already counted in user/nice
    total -= getattr(t, "guest", 0.0)
    total -= getattr(t, "guest_nice", 0.0)
    busy = total - t.idle - getattr(t, "iowait", 0.0)
    return busy, total

async def metrics_sampler() -> None:
    """Record CPU, memory and player count every METRICS_SAMPLE_SECONDS so the
    dashboard can draw history charts as soon as it opens."""
    prev_busy, prev_total = _cpu_busy_total()

    while True:
        try:
            await asyncio.sleep(METRICS_SAMPLE_SECONDS)

            busy, total = _cpu_busy_total()
            d_total = total - prev_total
            cpu = 0.0 if d_total <= 0 else (busy - prev_busy) / d_total * 100
            cpu = round(max(0.0, min(100.0, cpu)), 1)
            prev_busy, prev_total = busy, total

            mem = psutil.virtual_memory().percent
            online = await is_port_open()
            players = None
            if online:
                count = await get_player_count()
                players = count["online"] if count else None

            metrics_history.append({
                "t": int(time.time()),
                "cpu": cpu,
                "mem": round(mem, 1),
                "online": online,
                "players": players,
            })
        except asyncio.CancelledError:
            raise
        except Exception as e:
            print(f"Metrics sampler error: {e}")

@app.on_event("startup")
async def on_startup() -> None:
    psutil.cpu_percent(interval=None)  # prime; first call always returns 0.0
    # A crash or SIGKILL mid-backup leaves a half-written zip behind.
    for stale in (MC_DIR / "backups").glob("*.zip.part"):
        stale.unlink(missing_ok=True)
    asyncio.create_task(backup_scheduler())
    asyncio.create_task(idle_stop_watcher())
    asyncio.create_task(metrics_sampler())

@app.on_event("shutdown")
async def on_shutdown() -> None:
    shutdown_requested.set()  # makes a running backup zip abort promptly

# =====================================================================
# Auth endpoints
# =====================================================================

@app.post("/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest, http_request: Request):
    check_login_rate_limit(http_request)
    user_ok = hmac.compare_digest(request.username.encode(), PANEL_USER.encode())
    pass_ok = hmac.compare_digest(request.password.encode(), PANEL_PASS.encode())
    if user_ok & pass_ok:
        return LoginResponse(token=create_token(request.username))
    raise HTTPException(status_code=401, detail="Invalid credentials")

# =====================================================================
# Server endpoints
# =====================================================================

@app.get("/server/status", response_model=ServerStatus)
async def get_status(username: str = Depends(verify_token)):
    online = await is_port_open()
    players = await get_player_count() if online else None
    return ServerStatus(
        online=online,
        players=players,
        port=MC_PORT,
        idleSeconds=current_idle_seconds(),
        # Only meaningful while the server is actually down.
        lastStopReason=None if online else last_stop_reason,
    )

@app.post("/server/start", response_model=GenericResponse)
async def server_start(username: str = Depends(verify_token)):
    if not await start_server():
        raise HTTPException(status_code=500, detail="Failed to start server")
    return GenericResponse(ok=True, message="Server started")

@app.post("/server/stop", response_model=GenericResponse)
async def server_stop(username: str = Depends(verify_token)):
    if not await stop_server():
        raise HTTPException(status_code=500, detail="Failed to stop server")
    return GenericResponse(ok=True, message="Server stopped")

@app.post("/server/restart", response_model=GenericResponse)
async def server_restart(username: str = Depends(verify_token)):
    if not await stop_server():
        raise HTTPException(status_code=500, detail="Failed to stop server")
    await asyncio.sleep(3)
    if not await start_server():
        raise HTTPException(status_code=500, detail="Failed to start server")
    return GenericResponse(ok=True, message="Server restarted")

@app.post("/server/command", response_model=GenericResponse)
async def server_command(req: CommandRequest, username: str = Depends(verify_token)):
    command = req.command.strip()
    if not command:
        raise HTTPException(status_code=400, detail="Empty command")
    if len(command) > 256:
        raise HTTPException(status_code=400, detail="Command too long")
    if any(ord(c) < 32 for c in command):
        raise HTTPException(status_code=400, detail="Invalid characters in command")
    await require_console()
    await send_console_raw(command)
    return GenericResponse(ok=True, message="Command sent")

# =====================================================================
# Logs
# =====================================================================

@app.get("/logs/last")
async def get_logs(
    lines: int = Query(200, ge=1, le=1000),
    username: str = Depends(verify_token),
):
    log_file = MC_DIR / "logs" / "latest.log"
    if not log_file.exists():
        return PlainTextResponse("No log file yet.")

    def tail() -> str:
        with open(log_file, "r", errors="replace") as f:
            return "".join(f.readlines()[-lines:])

    try:
        return PlainTextResponse(await asyncio.to_thread(tail))
    except Exception as e:
        return PlainTextResponse(f"Error reading logs: {e}")

@app.websocket("/ws/logs")
async def websocket_logs(websocket: WebSocket, token: Optional[str] = Query(None)):
    """Live log stream.

    Auth: preferred — client sends the JWT as the first text frame after
    connecting and receives "__ok__". Legacy ?token= query param still accepted
    (slated for removal; it leaks tokens into access logs).
    """
    await websocket.accept()

    authed = False
    if token and decode_token(token):
        authed = True  # legacy path — no ack, old clients don't expect one
    else:
        try:
            first = await asyncio.wait_for(websocket.receive_text(), timeout=5)
            if decode_token(first):
                authed = True
                await websocket.send_text("__ok__")
        except Exception:
            pass

    if not authed:
        await websocket.close(code=1008)
        return

    log_file = MC_DIR / "logs" / "latest.log"
    try:
        file_pos = log_file.stat().st_size if log_file.exists() else 0
        heartbeat = 0
        while True:
            if log_file.exists():
                size = log_file.stat().st_size
                if size < file_pos:
                    file_pos = 0  # log rotated
                if size > file_pos:
                    with open(log_file, "r", errors="replace") as f:
                        f.seek(file_pos)
                        data = f.read()
                        file_pos = f.tell()
                    if data:
                        await websocket.send_text(data)

            heartbeat += 1
            if heartbeat >= 30:
                heartbeat = 0
                await websocket.send_text("")  # keepalive; surfaces dead peers

            await asyncio.sleep(1)
    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")

# =====================================================================
# System metrics
# =====================================================================

def collect_metrics() -> dict:
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage(str(MC_DIR))

    java = None
    for proc in psutil.process_iter(["name", "cmdline"]):
        try:
            if proc.info["name"] == "java" and any(
                MC_JAR in (arg or "") for arg in (proc.info["cmdline"] or [])
            ):
                with proc.oneshot():
                    java = {
                        "rssBytes": proc.memory_info().rss,
                        "cpuPercent": proc.cpu_percent(interval=None),
                        "uptimeSeconds": int(time.time() - proc.create_time()),
                    }
                break
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue

    return {
        "cpuPercent": psutil.cpu_percent(interval=None),
        "memory": {
            "usedBytes": memory.used,
            "totalBytes": memory.total,
            "percent": memory.percent,
        },
        "disk": {
            "usedBytes": disk.used,
            "totalBytes": disk.total,
            "percent": disk.percent,
        },
        "java": java,
    }

@app.get("/system/metrics")
async def system_metrics(username: str = Depends(verify_token)):
    return await asyncio.to_thread(collect_metrics)

@app.get("/system/metrics/history")
async def system_metrics_history(
    hours: int = Query(24, ge=1, le=24),
    username: str = Depends(verify_token),
):
    """Samples taken every METRICS_SAMPLE_SECONDS since the panel started (max 24 h)."""
    cutoff = time.time() - hours * 3600
    return {
        "intervalSeconds": METRICS_SAMPLE_SECONDS,
        "points": [p for p in metrics_history if p["t"] >= cutoff],
    }

# =====================================================================
# Players
# =====================================================================

def read_json_list(path: Path) -> list:
    """Read a Minecraft JSON list file, tolerating a transient mid-write state."""
    for attempt in range(2):
        try:
            if not path.exists():
                return []
            data = json.loads(path.read_text())
            return data if isinstance(data, list) else []
        except Exception:
            if attempt == 0:
                time.sleep(0.2)
    return []

def write_json_list(path: Path, data: list) -> None:
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, indent=2))
    os.replace(tmp, path)

def dedupe_players(entries: list) -> list:
    """Collapse duplicate entries for the same player name.

    A server that switched online-mode ends up with two UUIDs (Mojang + offline)
    per player; the panel operates on names, so show each name once.
    """
    seen = set()
    result = []
    for entry in entries:
        key = str(entry.get("name", "")).lower() or str(entry.get("uuid", "")).lower()
        if key in seen:
            continue
        seen.add(key)
        result.append(entry)
    return result

def uuid_for_name(name: str) -> Optional[str]:
    """Look up a player's UUID from files the server maintains."""
    lower = name.lower()
    for path in (
        MC_DIR / "usercache.json",
        MC_DIR / "whitelist.json",
        MC_DIR / "ops.json",
        MC_DIR / "banned-players.json",
    ):
        for entry in read_json_list(path):
            if str(entry.get("name", "")).lower() == lower and entry.get("uuid"):
                return entry["uuid"]
    return None

def op_permission_level() -> int:
    try:
        for line in properties_path().read_text().splitlines():
            if line.strip().startswith("op-permission-level="):
                return int(line.split("=", 1)[1].strip())
    except Exception:
        pass
    return 4

@app.get("/players")
async def get_players(username: str = Depends(verify_token)):
    running = await is_port_open()

    online = []
    count = None
    if running:
        try:
            server = await JavaServer.async_lookup(MC_ADDR)
            status = await asyncio.wait_for(server.async_status(), timeout=5)
            count = {"online": status.players.online, "max": status.players.max}
            if status.players.sample:
                online = [{"name": p.name, "uuid": p.id} for p in status.players.sample]
        except Exception:
            pass

    whitelist = await asyncio.to_thread(read_json_list, MC_DIR / "whitelist.json")
    ops = await asyncio.to_thread(read_json_list, MC_DIR / "ops.json")
    banned = await asyncio.to_thread(read_json_list, MC_DIR / "banned-players.json")

    return {
        "serverRunning": running,
        "playerCount": count,
        "online": online,
        "whitelist": dedupe_players(whitelist),
        "ops": dedupe_players(ops),
        "banned": dedupe_players(banned),
    }

# Player mutations work in two modes:
#  - server running: inject the real console command (the server owns its files)
#  - server stopped: edit the JSON file directly (the server reads it at boot)

async def console_or_offline(command: str, offline_edit, post_clean=None) -> GenericResponse:
    if await is_screen_running():
        await send_console_raw(command)
        if post_clean is not None:
            # Console commands match players by their current (online-mode)
            # UUID, so stale offline-mode entries survive e.g. `deop <name>`.
            # Sweep the file afterwards so removals always stick.
            await asyncio.sleep(0.8)
            await asyncio.to_thread(post_clean)
        return GenericResponse(ok=True, message="Command sent")
    await asyncio.to_thread(offline_edit)
    return GenericResponse(ok=True, message="Saved — applies when the server starts")

def remove_by_name(path: Path, name: str) -> None:
    lower = name.lower()
    entries = read_json_list(path)
    remaining = [e for e in entries if str(e.get("name", "")).lower() != lower]
    if len(remaining) == len(entries):
        raise HTTPException(status_code=404, detail=f"{name} not found in {path.name}")
    write_json_list(path, remaining)

def remove_by_name_quiet(path: Path, name: str) -> None:
    """Like remove_by_name but a no-op when nothing matches."""
    lower = name.lower()
    entries = read_json_list(path)
    remaining = [e for e in entries if str(e.get("name", "")).lower() != lower]
    if len(remaining) != len(entries):
        write_json_list(path, remaining)

def add_entry(path: Path, name: str, extra: Optional[dict] = None) -> None:
    entries = read_json_list(path)
    if any(str(e.get("name", "")).lower() == name.lower() for e in entries):
        return  # already present
    uuid = uuid_for_name(name)
    if not uuid:
        raise HTTPException(
            status_code=409,
            detail=f"Unknown player '{name}' — they must have joined before, or start the server to add them",
        )
    entries.append({"uuid": uuid, "name": name, **(extra or {})})
    write_json_list(path, entries)

@app.post("/players/whitelist/add", response_model=GenericResponse)
async def whitelist_add(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    return await console_or_offline(
        f"whitelist add {name}",
        lambda: add_entry(MC_DIR / "whitelist.json", name),
    )

@app.post("/players/whitelist/remove", response_model=GenericResponse)
async def whitelist_remove(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    return await console_or_offline(
        f"whitelist remove {name}",
        lambda: remove_by_name(MC_DIR / "whitelist.json", name),
        post_clean=lambda: remove_by_name_quiet(MC_DIR / "whitelist.json", name),
    )

@app.post("/players/op", response_model=GenericResponse)
async def op_player(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    return await console_or_offline(
        f"op {name}",
        lambda: add_entry(
            MC_DIR / "ops.json",
            name,
            {"level": op_permission_level(), "bypassesPlayerLimit": False},
        ),
    )

@app.post("/players/deop", response_model=GenericResponse)
async def deop_player(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    return await console_or_offline(
        f"deop {name}",
        lambda: remove_by_name(MC_DIR / "ops.json", name),
        post_clean=lambda: remove_by_name_quiet(MC_DIR / "ops.json", name),
    )

@app.post("/players/kick", response_model=GenericResponse)
async def kick_player(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    reason = clean_reason(action.reason)
    # Kick is only meaningful on a running server — no offline equivalent.
    await require_console()
    await send_console_raw(f"kick {name} {reason}" if reason else f"kick {name}")
    return GenericResponse(ok=True, message="Command sent")

@app.post("/players/ban", response_model=GenericResponse)
async def ban_player(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    reason = clean_reason(action.reason)

    def offline_ban() -> None:
        add_entry(
            MC_DIR / "banned-players.json",
            name,
            {
                "created": time.strftime("%Y-%m-%d %H:%M:%S %z"),
                "source": "Server",
                "expires": "forever",
                "reason": reason or "Banned by an operator",
            },
        )

    return await console_or_offline(
        f"ban {name} {reason}" if reason else f"ban {name}",
        offline_ban,
    )

@app.post("/players/pardon", response_model=GenericResponse)
async def pardon_player(action: PlayerAction, username: str = Depends(verify_token)):
    name = valid_player_name(action.name)
    return await console_or_offline(
        f"pardon {name}",
        lambda: remove_by_name(MC_DIR / "banned-players.json", name),
        post_clean=lambda: remove_by_name_quiet(MC_DIR / "banned-players.json", name),
    )

SESSION_LINE_RE = re.compile(
    r'^\[(\d{2}:\d{2}:\d{2})\] \[Server thread/INFO\]: ([A-Za-z0-9_]{1,16}) (joined|left) the game'
)
ROTATED_LOG_RE = re.compile(r'^(\d{4}-\d{2}-\d{2})-\d+\.log\.gz$')

def parse_session_file(path: Path, gzipped: bool) -> list:
    """Extract (time_str, name, action) join/leave events from one log file."""
    events = []
    opener = gzip.open if gzipped else open
    with opener(path, "rt", errors="replace") as f:
        for line in f:
            m = SESSION_LINE_RE.match(line)
            if m:
                events.append((m.group(1), m.group(2), m.group(3)))
    return events

def date_events(raw: list, start_date: date) -> list:
    """Stamp events with dates, advancing the day when the clock rolls over."""
    out = []
    day_offset = 0
    prev = None
    for time_str, name, action in raw:
        if prev is not None and time_str < prev:
            day_offset += 1
        prev = time_str
        stamp = (start_date + timedelta(days=day_offset)).isoformat()
        out.append({"name": name, "action": action, "at": f"{stamp}T{time_str}"})
    return out

@app.get("/players/sessions")
async def player_sessions(
    days: int = Query(7, ge=1, le=30),
    username: str = Depends(verify_token),
):
    """Join/leave history parsed from the server logs."""
    def collect() -> list:
        logs_dir = MC_DIR / "logs"
        cutoff = date.today() - timedelta(days=days)
        events = []

        rotated = []
        for gz_file in logs_dir.glob("*.log.gz"):
            m = ROTATED_LOG_RE.match(gz_file.name)
            if m:
                file_date = date.fromisoformat(m.group(1))
                if file_date >= cutoff:
                    rotated.append((file_date, gz_file))
        rotated.sort(key=lambda t: (t[0], t[1].name))

        for file_date, path in rotated:
            try:
                events.extend(date_events(parse_session_file(path, True), file_date))
            except Exception:
                continue

        latest = logs_dir / "latest.log"
        if latest.exists():
            try:
                raw = parse_session_file(latest, False)
                # latest.log's date is only knowable from its mtime (the day of
                # its LAST line) — walk rollovers backwards to find the start.
                rollovers = sum(
                    1 for i in range(1, len(raw)) if raw[i][0] < raw[i - 1][0]
                )
                start = datetime.fromtimestamp(latest.stat().st_mtime).date() - timedelta(days=rollovers)
                events.extend(date_events(raw, start))
            except Exception:
                pass

        events.sort(key=lambda e: e["at"], reverse=True)
        return events[:300]

    return {"events": await asyncio.to_thread(collect)}

# =====================================================================
# server.properties
# =====================================================================

# key -> (kind, constraint). Deliberately excludes online-mode, server-port,
# server-ip, rcon.*, enable-status (the panel's status checks depend on it)
# and level-name (changing it re-points the world directory).
EDITABLE_PROPERTIES = {
    "motd": ("str", 250),
    "difficulty": ("enum", ["peaceful", "easy", "normal", "hard"]),
    "gamemode": ("enum", ["survival", "creative", "adventure", "spectator"]),
    "force-gamemode": ("bool", None),
    "hardcore": ("bool", None),
    "pvp": ("bool", None),
    "spawn-monsters": ("bool", None),
    "allow-nether": ("bool", None),
    "generate-structures": ("bool", None),
    "enable-command-block": ("bool", None),
    "max-players": ("int", (1, 200)),
    "white-list": ("bool", None),
    "enforce-whitelist": ("bool", None),
    "hide-online-players": ("bool", None),
    "player-idle-timeout": ("int", (0, 1440)),
    "op-permission-level": ("enum", ["1", "2", "3", "4"]),
    "view-distance": ("int", (3, 32)),
    "simulation-distance": ("int", (3, 32)),
    "spawn-protection": ("int", (0, 100)),
    "entity-broadcast-range-percentage": ("int", (10, 1000)),
    "max-world-size": ("int", (1, 29999984)),
    "pause-when-empty-seconds": ("int", (-1, 86400)),
    "allow-flight": ("bool", None),
    "resource-pack": ("str", 300),
    "require-resource-pack": ("bool", None),
}

# server.properties is a Java .properties file: non-ASCII characters (like the
# § used for MOTD colors) live in the file as \uXXXX escapes, and newlines
# as \n. Decode when reading, encode when writing.

def decode_prop_value(value: str) -> str:
    value = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), value)
    return value.replace("\\n", "\n")

def encode_prop_value(value: str) -> str:
    value = value.replace("\n", "\\n")
    return "".join(
        c if 32 <= ord(c) < 127 else f"\\u{ord(c):04x}" for c in value
    )

def properties_path() -> Path:
    return MC_DIR / "server.properties"

def validate_property(key: str, value: str) -> str:
    if key not in EDITABLE_PROPERTIES:
        raise HTTPException(status_code=400, detail=f"Property '{key}' is not editable")
    kind, constraint = EDITABLE_PROPERTIES[key]
    # Keep newlines in strings (the MOTD supports a second line); strip other
    # control characters everywhere.
    value = "".join(
        c for c in str(value) if ord(c) >= 32 or (kind == "str" and c == "\n")
    ).strip()
    if kind == "bool":
        if value not in ("true", "false"):
            raise HTTPException(status_code=400, detail=f"'{key}' must be true or false")
    elif kind == "int":
        try:
            n = int(value)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"'{key}' must be a number")
        lo, hi = constraint
        if not lo <= n <= hi:
            raise HTTPException(status_code=400, detail=f"'{key}' must be between {lo} and {hi}")
    elif kind == "enum":
        if value not in constraint:
            raise HTTPException(status_code=400, detail=f"'{key}' must be one of: {', '.join(constraint)}")
    elif kind == "str":
        if len(value) > constraint:
            raise HTTPException(status_code=400, detail=f"'{key}' too long (max {constraint})")
    return value

@app.get("/server/properties")
async def get_properties(username: str = Depends(verify_token)):
    path = properties_path()
    if not path.exists():
        raise HTTPException(status_code=404, detail="server.properties not found")
    raw = await asyncio.to_thread(path.read_text)

    properties = {}
    for line in raw.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, _, value = stripped.partition("=")
        properties[key.strip()] = decode_prop_value(value.strip())

    return {
        "properties": properties,
        "raw": raw,
        "editable": list(EDITABLE_PROPERTIES.keys()),
    }

@app.put("/server/properties")
async def update_properties(update: PropertiesUpdate, username: str = Depends(verify_token)):
    if not update.properties:
        raise HTTPException(status_code=400, detail="No properties provided")
    validated = {k: validate_property(k, v) for k, v in update.properties.items()}

    path = properties_path()
    if not path.exists():
        raise HTTPException(status_code=404, detail="server.properties not found")

    def write() -> None:
        lines = path.read_text().splitlines(keepends=True)
        remaining = {k: encode_prop_value(v) for k, v in validated.items()}
        out = []
        for line in lines:
            stripped = line.strip()
            if stripped and not stripped.startswith("#") and "=" in stripped:
                key = stripped.partition("=")[0].strip()
                if key in remaining:
                    newline = "\n" if line.endswith("\n") else ""
                    out.append(f"{key}={remaining.pop(key)}{newline}")
                    continue
            out.append(line)
        if remaining:
            if out and not out[-1].endswith("\n"):
                out[-1] += "\n"
            for key, value in remaining.items():
                out.append(f"{key}={value}\n")
        tmp = path.with_suffix(".properties.tmp")
        tmp.write_text("".join(out))
        os.replace(tmp, path)

    await asyncio.to_thread(write)
    return {"ok": True, "restartRequired": True}

# =====================================================================
# Server icon
# =====================================================================

MAX_ICON_BYTES = 256 * 1024

def png_dimensions(data: bytes) -> Optional[tuple]:
    if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return (
        int.from_bytes(data[16:20], "big"),
        int.from_bytes(data[20:24], "big"),
    )

@app.get("/server/icon")
async def get_server_icon():
    # Deliberately public: every Minecraft client already sees this image in
    # the multiplayer list, and the Discord bot embeds it from here.
    icon = MC_DIR / "server-icon.png"
    if not icon.exists():
        raise HTTPException(status_code=404, detail="No server icon set")
    return FileResponse(icon, media_type="image/png", filename="server-icon.png")

@app.post("/server/icon")
async def set_server_icon(
    file: UploadFile = File(...),
    username: str = Depends(verify_token),
):
    data = await file.read(MAX_ICON_BYTES + 1)
    if len(data) > MAX_ICON_BYTES:
        raise HTTPException(status_code=413, detail="Icon too large (max 256 KB)")
    dims = png_dimensions(data)
    if dims is None:
        raise HTTPException(status_code=400, detail="Icon must be a PNG file")
    if dims != (64, 64):
        raise HTTPException(status_code=400, detail="Icon must be exactly 64×64 pixels")

    icon = MC_DIR / "server-icon.png"
    tmp = icon.with_suffix(".png.tmp")
    tmp.write_bytes(data)
    os.replace(tmp, icon)
    return {"ok": True, "restartRequired": True}

# =====================================================================
# Backups
# =====================================================================

@app.get("/backups/list")
async def list_backups(username: str = Depends(verify_token)):
    backup_dir = MC_DIR / "backups"
    backup_dir.mkdir(exist_ok=True)
    backups = [
        {"id": f.name, "sizeBytes": f.stat().st_size}
        for f in backup_dir.glob("*.zip")
    ]
    return {"backups": sorted(backups, key=lambda x: x["id"], reverse=True)}

@app.post("/backups/create")
async def create_backup(username: str = Depends(verify_token)):
    name = await perform_backup()
    return {"id": name, "ok": True}

@app.get("/backups/download/{backup_id}")
async def download_backup(backup_id: str, username: str = Depends(verify_token)):
    backup_id = safe_name(backup_id, suffix=".zip")
    backup_file = resolve_in(MC_DIR / "backups", backup_id)
    if not backup_file.exists():
        raise HTTPException(status_code=404, detail="Backup not found")
    return FileResponse(backup_file, media_type="application/zip", filename=backup_id)

@app.post("/backups/delete/{backup_id}", response_model=GenericResponse)
async def delete_backup(backup_id: str, username: str = Depends(verify_token)):
    backup_id = safe_name(backup_id, suffix=".zip")
    backup_file = resolve_in(MC_DIR / "backups", backup_id)
    if not backup_file.exists():
        raise HTTPException(status_code=404, detail="Backup not found")
    backup_file.unlink()
    return GenericResponse(ok=True, message="Backup deleted")

RESTORE_TOP_LEVEL = {"world", "world_nether", "world_the_end", "server.properties"}

@app.post("/backups/restore/{backup_id}", response_model=GenericResponse)
async def restore_backup(backup_id: str, username: str = Depends(verify_token)):
    backup_id = safe_name(backup_id, suffix=".zip")
    backup_file = resolve_in(MC_DIR / "backups", backup_id)
    if not backup_file.exists():
        raise HTTPException(status_code=404, detail="Backup not found")
    if backup_lock.locked():
        raise HTTPException(status_code=409, detail="Backup already in progress")

    async with backup_lock:
        was_running = await is_port_open()
        if was_running and not await stop_server():
            raise HTTPException(status_code=500, detail="Failed to stop server for restore")

        def extract() -> None:
            with zipfile.ZipFile(backup_file, "r") as zip_ref:
                names = zip_ref.namelist()
                new_format = any(n.startswith("world/") for n in names)
                if new_format:
                    # New format: entries prefixed world/, world_nether/, ... extract into MC_DIR
                    for n in names:
                        top = Path(n).parts[0] if Path(n).parts else ""
                        if top not in RESTORE_TOP_LEVEL:
                            raise HTTPException(status_code=400, detail="Backup archive contains unexpected paths")
                    validate_zip_members(zip_ref, MC_DIR)
                    safety = MC_DIR / f"world_backup_{int(time.time())}"
                    safety.mkdir()
                    for dirname in ("world", "world_nether", "world_the_end"):
                        d = MC_DIR / dirname
                        if d.exists():
                            shutil.move(str(d), str(safety / dirname))
                    zip_ref.extractall(MC_DIR)
                else:
                    # Legacy format: world contents at archive root; extract into world/
                    world_dir = MC_DIR / "world"
                    validate_zip_members(zip_ref, world_dir)
                    if world_dir.exists():
                        safety = MC_DIR / f"world_backup_{int(time.time())}"
                        shutil.move(str(world_dir), str(safety))
                    world_dir.mkdir()
                    zip_ref.extractall(world_dir)

            # Keep only the newest safety copy; older piles are pruned.
            safety_dirs = sorted(
                MC_DIR.glob("world_backup_*"),
                key=lambda p: p.name,
                reverse=True,
            )
            for old in safety_dirs[1:]:
                shutil.rmtree(old, ignore_errors=True)

        try:
            await asyncio.to_thread(extract)
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Restore failed: {e}")
        finally:
            if was_running:
                await start_server()

    return GenericResponse(ok=True, message="Backup restored")

# =====================================================================
# Backup schedule
# =====================================================================

TIME_RE = re.compile(r'^([01]\d|2[0-3]):[0-5]\d$')

@app.get("/backups/schedule")
async def get_schedule(username: str = Depends(verify_token)):
    return load_schedule()

@app.put("/backups/schedule")
async def put_schedule(update: ScheduleUpdate, username: str = Depends(verify_token)):
    if not TIME_RE.match(update.time):
        raise HTTPException(status_code=400, detail="Time must be HH:MM (24h)")
    if not 1 <= update.retention <= 30:
        raise HTTPException(status_code=400, detail="Retention must be between 1 and 30")
    config = load_schedule()
    config.update({
        "enabled": update.enabled,
        "time": update.time,
        "retention": update.retention,
    })
    save_schedule(config)
    return config

# =====================================================================
# Mods
# =====================================================================

# sha512 per jar lets the frontend resolve name/description/icon via
# Modrinth's version_files API. Cached by (name, size, mtime).
_mod_hash_cache: dict = {}

def jar_sha512(path: Path) -> str:
    stat = path.stat()
    key = (path.name, stat.st_size, int(stat.st_mtime))
    cached = _mod_hash_cache.get(key)
    if cached:
        return cached
    digest = hashlib.sha512()
    with open(path, "rb") as f:
        while chunk := f.read(1024 * 1024):
            digest.update(chunk)
    result = digest.hexdigest()
    _mod_hash_cache[key] = result
    return result

@app.get("/mods")
async def list_mods(username: str = Depends(verify_token)):
    mods_dir = MC_DIR / "mods"
    mods_disabled_dir = MC_DIR / "mods_disabled"
    mods_dir.mkdir(exist_ok=True)
    mods_disabled_dir.mkdir(exist_ok=True)

    def build() -> list:
        mods = []
        for directory, enabled in ((mods_dir, True), (mods_disabled_dir, False)):
            for f in directory.glob("*.jar"):
                mods.append({
                    "file": f.name,
                    "enabled": enabled,
                    "sizeBytes": f.stat().st_size,
                    "sha512": jar_sha512(f),
                })
        return sorted(mods, key=lambda x: x["file"].lower())

    return {"mods": await asyncio.to_thread(build)}

@app.post("/mods/upload")
async def upload_mod(
    file: UploadFile = File(...),
    username: str = Depends(verify_token),
):
    filename = safe_name(Path(file.filename or "").name, suffix=".jar")
    mods_dir = MC_DIR / "mods"
    mods_dir.mkdir(exist_ok=True)

    dest = resolve_in(mods_dir, filename)
    tmp_path = mods_dir / (filename + ".part")
    size = 0
    try:
        with open(tmp_path, "wb") as f:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="File too large (max 300 MB)")
                f.write(chunk)
        os.replace(tmp_path, dest)
    except HTTPException:
        tmp_path.unlink(missing_ok=True)
        raise
    except Exception as e:
        tmp_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")

    return {"ok": True, "file": filename}

# Only Modrinth's CDN — this endpoint downloads server-side, so an open URL
# would be an SSRF hole.
ALLOWED_MOD_HOSTS = {"cdn.modrinth.com"}

@app.post("/mods/install")
async def install_mod(action: ModInstall, username: str = Depends(verify_token)):
    from urllib.parse import urlparse
    from urllib.request import Request as UrlRequest, urlopen

    filename = safe_name(action.filename, suffix=".jar")
    parsed = urlparse(action.url)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_MOD_HOSTS:
        raise HTTPException(status_code=400, detail="Only downloads from cdn.modrinth.com are allowed")

    mods_dir = MC_DIR / "mods"
    mods_dir.mkdir(exist_ok=True)
    dest = resolve_in(mods_dir, filename)
    tmp_path = mods_dir / (filename + ".part")

    def download() -> None:
        request = UrlRequest(action.url, headers={"User-Agent": "mc-panel/2.0"})
        size = 0
        try:
            with urlopen(request, timeout=60) as response:
                # urlopen follows redirects; make sure we didn't get bounced off-host
                final_host = urlparse(response.geturl()).hostname
                if final_host not in ALLOWED_MOD_HOSTS:
                    raise HTTPException(status_code=400, detail="Download redirected to a disallowed host")
                with open(tmp_path, "wb") as f:
                    while chunk := response.read(1024 * 1024):
                        size += len(chunk)
                        if size > MAX_UPLOAD_BYTES:
                            raise HTTPException(status_code=413, detail="Mod file too large")
                        f.write(chunk)
            os.replace(tmp_path, dest)
        except HTTPException:
            tmp_path.unlink(missing_ok=True)
            raise
        except Exception as e:
            tmp_path.unlink(missing_ok=True)
            raise HTTPException(status_code=502, detail=f"Download failed: {e}")

    await asyncio.to_thread(download)
    return {"ok": True, "file": filename}

@app.post("/mods/disable", response_model=GenericResponse)
async def disable_mod(action: ModAction, username: str = Depends(verify_token)):
    filename = safe_name(action.file, suffix=".jar")
    mods_disabled_dir = MC_DIR / "mods_disabled"
    mods_disabled_dir.mkdir(exist_ok=True)
    source = resolve_in(MC_DIR / "mods", filename)
    if not source.exists():
        raise HTTPException(status_code=404, detail="Mod not found")
    shutil.move(str(source), str(mods_disabled_dir / filename))
    return GenericResponse(ok=True, message="Mod disabled")

@app.post("/mods/enable", response_model=GenericResponse)
async def enable_mod(action: ModAction, username: str = Depends(verify_token)):
    filename = safe_name(action.file, suffix=".jar")
    mods_dir = MC_DIR / "mods"
    mods_dir.mkdir(exist_ok=True)
    source = resolve_in(MC_DIR / "mods_disabled", filename)
    if not source.exists():
        raise HTTPException(status_code=404, detail="Mod not found")
    shutil.move(str(source), str(mods_dir / filename))
    return GenericResponse(ok=True, message="Mod enabled")

@app.post("/mods/delete", response_model=GenericResponse)
async def delete_mod(action: ModAction, username: str = Depends(verify_token)):
    filename = safe_name(action.file, suffix=".jar")
    mod_path = resolve_in(MC_DIR / "mods", filename)
    if not mod_path.exists():
        mod_path = resolve_in(MC_DIR / "mods_disabled", filename)
    if not mod_path.exists():
        raise HTTPException(status_code=404, detail="Mod not found")
    mod_path.unlink()
    return GenericResponse(ok=True, message="Mod deleted")

# =====================================================================
# Dynmap proxy
# =====================================================================

# The map mod's web server (BlueMap, port 8100) runs inside the Minecraft
# server process on a port that is not forwarded to the internet; the panel
# relays it. Deliberately unauthenticated: it has to load in an <iframe>,
# and the map is read-only.
MAP_URL = os.getenv("MAP_URL", "http://127.0.0.1:8100")

@app.get("/map")
async def map_root():
    # Trailing slash matters: dynmap's index.html uses relative asset paths.
    return RedirectResponse(url="/map/")

async def _stream_sse(path: str, query: str):
    """Relay BlueMap's never-ending Server-Sent Events stream.

    Plain asyncio streams rather than urllib in a worker thread: the relay is
    cancelled the moment the browser leaves or the panel shuts down (a thread
    blocked in read() used to hold panel restarts until systemd's SIGKILL),
    and an open map tab no longer pins one of the shared threadpool workers.
    """
    url = urlsplit(MAP_URL)
    host, port = url.hostname or "127.0.0.1", url.port or 80
    target = f"/{path}" + (f"?{query}" if query else "")
    try:
        reader, writer = await asyncio.wait_for(asyncio.open_connection(host, port), 5)
    except (OSError, asyncio.TimeoutError):
        return  # map not running; the browser's EventSource retries by itself
    try:
        writer.write(
            f"GET {target} HTTP/1.1\r\nHost: {host}:{port}\r\n"
            "Accept: text/event-stream\r\nUser-Agent: mc-panel-proxy\r\n"
            "Connection: close\r\n\r\n".encode()
        )
        await writer.drain()
        if b" 200 " not in await reader.readline():
            return
        chunked = False
        while (line := await reader.readline()) not in (b"\r\n", b"\n", b""):
            name, _, value = line.partition(b":")
            if name.strip().lower() == b"transfer-encoding" and b"chunked" in value.lower():
                chunked = True
        if not chunked:
            while chunk := await reader.read(8192):
                yield chunk
            return
        # BlueMap answers with Transfer-Encoding: chunked; pass on the payload.
        while True:
            size_line = await reader.readline()
            size = int(size_line.split(b";", 1)[0].strip() or b"0", 16)
            if size == 0:
                return
            yield await reader.readexactly(size)
            await reader.readexactly(2)  # CRLF that closes each chunk
    except (OSError, ValueError, asyncio.IncompleteReadError):
        return
    finally:
        writer.close()

@app.get("/map/{path:path}")
async def map_proxy(request: Request, path: str = ""):
    from urllib.error import HTTPError, URLError
    from urllib.request import Request as UrlRequest, urlopen

    query = request.url.query
    target = f"{MAP_URL}/{path}" + (f"?{query}" if query else "")

    # BlueMap pushes live updates (player positions etc.) over a Server-Sent
    # Events stream. That response never ends, so it must be streamed through
    # chunk by chunk — buffering it kills live updates entirely.
    if path.endswith("live/sse"):
        return StreamingResponse(
            _stream_sse(path, query),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-store",
                # Tells nginx/openresty not to buffer this response either.
                "X-Accel-Buffering": "no",
            },
        )

    # Headers the browser needs for correct caching. Dropping Cache-Control
    # made browsers cache the live player feed — positions froze until reload.
    PASS_HEADERS = ("Cache-Control", "ETag", "Last-Modified", "Expires")

    def fetch():
        req = UrlRequest(target, headers={"User-Agent": "mc-panel-proxy"})
        try:
            with urlopen(req, timeout=30) as resp:
                headers = {h: resp.headers[h] for h in PASS_HEADERS if resp.headers.get(h)}
                return (
                    resp.status,
                    resp.headers.get("Content-Type", "application/octet-stream"),
                    headers,
                    resp.read(),
                )
        except HTTPError as e:
            return e.code, e.headers.get("Content-Type", "text/plain"), {}, e.read()
        except URLError:
            return None

    result = await asyncio.to_thread(fetch)
    if result is None:
        return Response(
            content="Map unavailable — the Minecraft server is not running.",
            status_code=503,
            media_type="text/plain",
        )
    status_code, content_type, headers, body = result
    if "/live/" in path or path.startswith("live/"):
        headers.setdefault("Cache-Control", "no-store")
    return Response(
        content=body,
        status_code=status_code,
        media_type=content_type,
        headers=headers,
    )

# =====================================================================
# Health
# =====================================================================

@app.get("/")
async def root():
    return {
        "status": "Minecraft Control Panel API",
        "version": "2.0",
        "mcVersion": MC_VERSION,
        "loader": "fabric",
        "address": MC_PUBLIC_ADDRESS,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8081)
