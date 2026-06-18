from fastapi import FastAPI, APIRouter, Depends, HTTPException, Header, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import bcrypt
import jwt
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'nexora-dev-secret-change-in-prod')
JWT_ALGO = 'HS256'
JWT_EXP_DAYS = 30

app = FastAPI(title="Nexora API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("nexora")


# ---------- Utilities ----------
def now_utc():
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def hash_pw(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def verify_pw(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except Exception:
        return False


def make_jwt(user_id: str) -> str:
    payload = {"uid": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


def decode_jwt(token: str) -> Optional[str]:
    try:
        data = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        return data.get("uid")
    except Exception:
        return None


# ---------- Models ----------
class UserPublic(BaseModel):
    user_id: str
    email: str
    name: str
    photo: Optional[str] = None
    college: Optional[str] = None
    branch: Optional[str] = None
    grad_year: Optional[int] = None
    bio: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    verified: bool = False
    is_admin: bool = False
    created_at: str


class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class GoogleSessionIn(BaseModel):
    session_token: str


class ProfileUpdateIn(BaseModel):
    name: Optional[str] = None
    photo: Optional[str] = None
    college: Optional[str] = None
    branch: Optional[str] = None
    grad_year: Optional[int] = None
    bio: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None


class TeamMember(BaseModel):
    name: str
    role: Optional[str] = None


class ListingIn(BaseModel):
    title: str
    tagline: str
    description: str
    category: Literal["AI/ML", "Web Dev", "IoT", "Robotics", "Mobile", "Hardware", "Other"]
    tech_stack: List[str] = []
    stage: Literal["Idea", "Prototype", "Built & Working", "Looking for Funding"]
    cover_image: Optional[str] = None  # base64 or URL
    demo_video: Optional[str] = None
    pitch_deck: Optional[str] = None  # base64 or URL
    team: List[TeamMember] = []
    buy_enabled: bool = False
    buy_price: Optional[float] = None
    subscribe_enabled: bool = False
    subscribe_price: Optional[float] = None
    subscribe_perks: Optional[str] = None
    invest_enabled: bool = False
    files_access: Optional[str] = None  # unlocked text/links after Buy
    

class PledgeIn(BaseModel):
    amount: float
    message: Optional[str] = None


class MessageIn(BaseModel):
    listing_id: str
    to_user_id: str
    body: str


def listing_doc_to_out(d: dict) -> dict:
    d.pop("_id", None)
    if "created_at" in d and isinstance(d["created_at"], datetime):
        d["created_at"] = iso(d["created_at"])
    return d


def user_to_public(u: dict) -> dict:
    return {
        "user_id": u["user_id"],
        "email": u["email"],
        "name": u.get("name", ""),
        "photo": u.get("photo"),
        "college": u.get("college"),
        "branch": u.get("branch"),
        "grad_year": u.get("grad_year"),
        "bio": u.get("bio"),
        "linkedin": u.get("linkedin"),
        "github": u.get("github"),
        "verified": u.get("verified", False),
        "is_admin": u.get("is_admin", False),
        "created_at": iso(u.get("created_at", now_utc())),
    }


# ---------- Auth ----------
async def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing auth")
    token = authorization.split(" ", 1)[1].strip()

    # Try JWT
    uid = decode_jwt(token)
    if uid:
        u = await db.users.find_one({"user_id": uid}, {"_id": 0})
        if u:
            return u

    # Try Google session_token
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if sess:
        exp = sess.get("expires_at")
        if exp and exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp and exp > now_utc():
            u = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})
            if u:
                return u
    raise HTTPException(status_code=401, detail="Invalid token")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin only")
    return user


@api.post("/auth/register")
async def register(body: RegisterIn):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(400, "Email already registered")
    uid = f"user_{uuid.uuid4().hex[:12]}"
    user = {
        "user_id": uid,
        "email": body.email.lower(),
        "name": body.name,
        "password_hash": hash_pw(body.password),
        "auth_provider": "email",
        "verified": False,
        "is_admin": False,
        "created_at": now_utc(),
    }
    await db.users.insert_one(user)
    token = make_jwt(uid)
    return {"token": token, "user": user_to_public(user)}


@api.post("/auth/login")
async def login(body: LoginIn):
    u = await db.users.find_one({"email": body.email.lower()})
    if not u or not u.get("password_hash") or not verify_pw(body.password, u["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    token = make_jwt(u["user_id"])
    return {"token": token, "user": user_to_public(u)}


@api.post("/auth/google")
async def google_session(body: GoogleSessionIn):
    # Verify session_token with Emergent backend
    async with httpx.AsyncClient(timeout=15) as hc:
        r = await hc.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": body.session_token},
        )
    if r.status_code != 200:
        raise HTTPException(401, "Invalid session token")
    data = r.json()
    email = (data.get("email") or "").lower()
    name = data.get("name") or email.split("@")[0]
    picture = data.get("picture")
    if not email:
        raise HTTPException(401, "No email from provider")

    u = await db.users.find_one({"email": email})
    if not u:
        uid = f"user_{uuid.uuid4().hex[:12]}"
        u = {
            "user_id": uid,
            "email": email,
            "name": name,
            "photo": picture,
            "auth_provider": "google",
            "verified": False,
            "is_admin": False,
            "created_at": now_utc(),
        }
        await db.users.insert_one(u)
    else:
        if not u.get("photo") and picture:
            await db.users.update_one({"user_id": u["user_id"]}, {"$set": {"photo": picture}})
            u["photo"] = picture

    # Store session
    await db.user_sessions.insert_one({
        "session_token": body.session_token,
        "user_id": u["user_id"],
        "expires_at": now_utc() + timedelta(days=7),
        "created_at": now_utc(),
    })
    return {"token": body.session_token, "user": user_to_public(u)}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user_to_public(user)


@api.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}


@api.patch("/profile")
async def update_profile(body: ProfileUpdateIn, user: dict = Depends(get_current_user)):
    patch = {k: v for k, v in body.model_dump().items() if v is not None}
    if patch:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": patch})
    u = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return user_to_public(u)


@api.get("/users/{user_id}")
async def get_user(user_id: str):
    u = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not u:
        raise HTTPException(404, "Not found")
    return user_to_public(u)


# ---------- Listings ----------
@api.post("/listings")
async def create_listing(body: ListingIn, user: dict = Depends(get_current_user)):
    lid = f"prj_{uuid.uuid4().hex[:12]}"
    doc = body.model_dump()
    doc.update({
        "listing_id": lid,
        "creator_id": user["user_id"],
        "creator_name": user.get("name"),
        "creator_photo": user.get("photo"),
        "creator_college": user.get("college"),
        "creator_verified": user.get("verified", False),
        "status": "approved",  # MVP: auto-approve; admin can change
        "buyers_count": 0,
        "subscribers_count": 0,
        "pledges_total": 0.0,
        "pledges_count": 0,
        "views": 0,
        "created_at": now_utc(),
    })
    await db.listings.insert_one(doc)
    return listing_doc_to_out(doc)


@api.get("/listings")
async def list_listings(
    q: Optional[str] = None,
    category: Optional[str] = None,
    stage: Optional[str] = None,
    college: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort: Optional[str] = "newest",  # newest, popular, funded
    creator_id: Optional[str] = None,
    status: Optional[str] = "approved",
    limit: int = 50,
):
    query: dict = {}
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if stage:
        query["stage"] = stage
    if college:
        query["creator_college"] = college
    if creator_id:
        query["creator_id"] = creator_id
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"tagline": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
            {"tech_stack": {"$regex": q, "$options": "i"}},
        ]
    if min_price is not None:
        query["buy_price"] = {**(query.get("buy_price") or {}), "$gte": min_price}
    if max_price is not None:
        query["buy_price"] = {**(query.get("buy_price") or {}), "$lte": max_price}

    sort_field = [("created_at", -1)]
    if sort == "popular":
        sort_field = [("buyers_count", -1), ("subscribers_count", -1), ("created_at", -1)]
    elif sort == "funded":
        sort_field = [("pledges_total", -1), ("created_at", -1)]

    cur = db.listings.find(query, {"_id": 0}).sort(sort_field).limit(limit)
    out = []
    async for d in cur:
        out.append(listing_doc_to_out(d))
    return out


@api.get("/listings/featured")
async def featured():
    cur = db.listings.find({"status": "approved"}, {"_id": 0}).sort(
        [("pledges_total", -1), ("buyers_count", -1), ("created_at", -1)]
    ).limit(5)
    out = []
    async for d in cur:
        out.append(listing_doc_to_out(d))
    return out


@api.get("/listings/{listing_id}")
async def get_listing(listing_id: str, authorization: Optional[str] = Header(None)):
    d = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    if not d:
        raise HTTPException(404, "Not found")
    # Hide files_access unless purchased or owner
    user_id = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        user_id = decode_jwt(token)
        if not user_id:
            sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
            if sess:
                user_id = sess.get("user_id")

    has_access = False
    if user_id == d.get("creator_id"):
        has_access = True
    elif user_id:
        purchased = await db.purchases.find_one({"listing_id": listing_id, "buyer_id": user_id})
        if purchased:
            has_access = True

    if not has_access:
        d["files_access"] = None
    d["has_access"] = has_access

    # Bump views non-blocking
    await db.listings.update_one({"listing_id": listing_id}, {"$inc": {"views": 1}})
    return listing_doc_to_out(d)


@api.patch("/listings/{listing_id}")
async def update_listing(listing_id: str, body: ListingIn, user: dict = Depends(get_current_user)):
    d = await db.listings.find_one({"listing_id": listing_id})
    if not d:
        raise HTTPException(404, "Not found")
    if d["creator_id"] != user["user_id"] and not user.get("is_admin"):
        raise HTTPException(403, "Forbidden")
    await db.listings.update_one({"listing_id": listing_id}, {"$set": body.model_dump()})
    d2 = await db.listings.find_one({"listing_id": listing_id}, {"_id": 0})
    return listing_doc_to_out(d2)


@api.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, user: dict = Depends(get_current_user)):
    d = await db.listings.find_one({"listing_id": listing_id})
    if not d:
        raise HTTPException(404, "Not found")
    if d["creator_id"] != user["user_id"] and not user.get("is_admin"):
        raise HTTPException(403, "Forbidden")
    await db.listings.delete_one({"listing_id": listing_id})
    return {"ok": True}


# ---------- Buy / Subscribe / Pledge (mocked Razorpay) ----------
@api.post("/listings/{listing_id}/buy")
async def buy_listing(listing_id: str, user: dict = Depends(get_current_user)):
    d = await db.listings.find_one({"listing_id": listing_id})
    if not d:
        raise HTTPException(404, "Not found")
    if not d.get("buy_enabled"):
        raise HTTPException(400, "Not for sale")
    if d["creator_id"] == user["user_id"]:
        raise HTTPException(400, "Cannot buy your own listing")
    existing = await db.purchases.find_one({"listing_id": listing_id, "buyer_id": user["user_id"]})
    if existing:
        return {"ok": True, "already": True}
    purchase = {
        "purchase_id": f"pur_{uuid.uuid4().hex[:12]}",
        "listing_id": listing_id,
        "listing_title": d.get("title"),
        "buyer_id": user["user_id"],
        "buyer_name": user.get("name"),
        "creator_id": d["creator_id"],
        "amount": d.get("buy_price", 0),
        "razorpay_order_id": f"order_mock_{uuid.uuid4().hex[:10]}",
        "razorpay_payment_id": f"pay_mock_{uuid.uuid4().hex[:10]}",
        "status": "paid",
        "provider": "mock",
        "created_at": now_utc(),
    }
    await db.purchases.insert_one(purchase)
    await db.listings.update_one({"listing_id": listing_id}, {"$inc": {"buyers_count": 1}})
    purchase.pop("_id", None)
    purchase["created_at"] = iso(purchase["created_at"])
    return purchase


@api.post("/listings/{listing_id}/subscribe")
async def subscribe_listing(listing_id: str, user: dict = Depends(get_current_user)):
    d = await db.listings.find_one({"listing_id": listing_id})
    if not d:
        raise HTTPException(404, "Not found")
    if not d.get("subscribe_enabled"):
        raise HTTPException(400, "Subscriptions not enabled")
    if d["creator_id"] == user["user_id"]:
        raise HTTPException(400, "Cannot subscribe to your own listing")
    existing = await db.subscriptions.find_one({
        "listing_id": listing_id, "subscriber_id": user["user_id"], "status": "active"
    })
    if existing:
        return {"ok": True, "already": True}
    sub = {
        "subscription_id": f"sub_{uuid.uuid4().hex[:12]}",
        "listing_id": listing_id,
        "listing_title": d.get("title"),
        "subscriber_id": user["user_id"],
        "subscriber_name": user.get("name"),
        "creator_id": d["creator_id"],
        "amount": d.get("subscribe_price", 0),
        "razorpay_subscription_id": f"sub_mock_{uuid.uuid4().hex[:10]}",
        "status": "active",
        "provider": "mock",
        "created_at": now_utc(),
    }
    await db.subscriptions.insert_one(sub)
    await db.listings.update_one({"listing_id": listing_id}, {"$inc": {"subscribers_count": 1}})
    sub.pop("_id", None)
    sub["created_at"] = iso(sub["created_at"])
    return sub


@api.post("/listings/{listing_id}/pledge")
async def pledge_listing(listing_id: str, body: PledgeIn, user: dict = Depends(get_current_user)):
    d = await db.listings.find_one({"listing_id": listing_id})
    if not d:
        raise HTTPException(404, "Not found")
    if not d.get("invest_enabled"):
        raise HTTPException(400, "Pledges not accepted")
    if d["creator_id"] == user["user_id"]:
        raise HTTPException(400, "Cannot pledge to your own listing")
    if body.amount <= 0:
        raise HTTPException(400, "Amount must be > 0")
    pledge = {
        "pledge_id": f"pld_{uuid.uuid4().hex[:12]}",
        "listing_id": listing_id,
        "listing_title": d.get("title"),
        "backer_id": user["user_id"],
        "backer_name": user.get("name"),
        "creator_id": d["creator_id"],
        "amount": body.amount,
        "message": body.message,
        "status": "expressed",
        "created_at": now_utc(),
    }
    await db.pledges.insert_one(pledge)
    await db.listings.update_one(
        {"listing_id": listing_id},
        {"$inc": {"pledges_total": body.amount, "pledges_count": 1}}
    )
    # notify creator (a system message in inbox)
    await db.messages.insert_one({
        "message_id": f"msg_{uuid.uuid4().hex[:12]}",
        "listing_id": listing_id,
        "from_user_id": user["user_id"],
        "from_name": user.get("name"),
        "to_user_id": d["creator_id"],
        "body": f"[Pledge] ₹{body.amount:.0f} — {body.message or 'Interested in investing'}",
        "created_at": now_utc(),
    })
    pledge.pop("_id", None)
    pledge["created_at"] = iso(pledge["created_at"])
    return pledge


# ---------- Dashboards ----------
@api.get("/dashboard/creator")
async def creator_dashboard(user: dict = Depends(get_current_user)):
    listings = []
    async for d in db.listings.find({"creator_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        listings.append(listing_doc_to_out(d))
    purchases = []
    async for p in db.purchases.find({"creator_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        p["created_at"] = iso(p["created_at"]) if isinstance(p.get("created_at"), datetime) else p.get("created_at")
        purchases.append(p)
    subs = []
    async for s in db.subscriptions.find({"creator_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        s["created_at"] = iso(s["created_at"]) if isinstance(s.get("created_at"), datetime) else s.get("created_at")
        subs.append(s)
    pledges = []
    async for pl in db.pledges.find({"creator_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        pl["created_at"] = iso(pl["created_at"]) if isinstance(pl.get("created_at"), datetime) else pl.get("created_at")
        pledges.append(pl)
    return {
        "listings": listings,
        "purchases": purchases,
        "subscriptions": subs,
        "pledges": pledges,
        "stats": {
            "total_listings": len(listings),
            "total_buyers": len(purchases),
            "total_subscribers": len([s for s in subs if s.get("status") == "active"]),
            "total_pledged": sum(p.get("amount", 0) for p in pledges),
            "total_revenue": sum(p.get("amount", 0) for p in purchases) + sum(s.get("amount", 0) for s in subs),
        },
    }


@api.get("/dashboard/backer")
async def backer_dashboard(user: dict = Depends(get_current_user)):
    purchases = []
    async for p in db.purchases.find({"buyer_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        p["created_at"] = iso(p["created_at"]) if isinstance(p.get("created_at"), datetime) else p.get("created_at")
        purchases.append(p)
    subs = []
    async for s in db.subscriptions.find({"subscriber_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        s["created_at"] = iso(s["created_at"]) if isinstance(s.get("created_at"), datetime) else s.get("created_at")
        subs.append(s)
    pledges = []
    async for pl in db.pledges.find({"backer_id": user["user_id"]}, {"_id": 0}).sort([("created_at", -1)]):
        pl["created_at"] = iso(pl["created_at"]) if isinstance(pl.get("created_at"), datetime) else pl.get("created_at")
        pledges.append(pl)
    return {"purchases": purchases, "subscriptions": subs, "pledges": pledges}


# ---------- Messages ----------
@api.post("/messages")
async def send_message(body: MessageIn, user: dict = Depends(get_current_user)):
    msg = {
        "message_id": f"msg_{uuid.uuid4().hex[:12]}",
        "listing_id": body.listing_id,
        "from_user_id": user["user_id"],
        "from_name": user.get("name"),
        "to_user_id": body.to_user_id,
        "body": body.body,
        "created_at": now_utc(),
    }
    await db.messages.insert_one(msg)
    msg.pop("_id", None)
    msg["created_at"] = iso(msg["created_at"])
    return msg


@api.get("/messages/threads")
async def list_threads(user: dict = Depends(get_current_user)):
    # Build threads keyed by (listing_id, other_user_id)
    uid = user["user_id"]
    cursor = db.messages.find(
        {"$or": [{"from_user_id": uid}, {"to_user_id": uid}]},
        {"_id": 0}
    ).sort([("created_at", -1)])
    threads = {}
    async for m in cursor:
        other = m["to_user_id"] if m["from_user_id"] == uid else m["from_user_id"]
        key = f"{m['listing_id']}::{other}"
        if key not in threads:
            threads[key] = {
                "listing_id": m["listing_id"],
                "other_user_id": other,
                "last_message": m["body"],
                "last_at": iso(m["created_at"]) if isinstance(m["created_at"], datetime) else m["created_at"],
            }
    # enrich
    out = []
    for t in threads.values():
        listing = await db.listings.find_one({"listing_id": t["listing_id"]}, {"_id": 0, "title": 1, "cover_image": 1})
        other_u = await db.users.find_one({"user_id": t["other_user_id"]}, {"_id": 0, "name": 1, "photo": 1})
        t["listing_title"] = listing.get("title") if listing else None
        t["listing_cover"] = listing.get("cover_image") if listing else None
        t["other_name"] = (other_u or {}).get("name", "User")
        t["other_photo"] = (other_u or {}).get("photo")
        out.append(t)
    return out


@api.get("/messages/{listing_id}/{peer_id}")
async def get_thread(listing_id: str, peer_id: str, user: dict = Depends(get_current_user)):
    uid = user["user_id"]
    cur = db.messages.find({
        "listing_id": listing_id,
        "$or": [
            {"from_user_id": uid, "to_user_id": peer_id},
            {"from_user_id": peer_id, "to_user_id": uid},
        ]
    }, {"_id": 0}).sort([("created_at", 1)])
    out = []
    async for m in cur:
        m["created_at"] = iso(m["created_at"]) if isinstance(m.get("created_at"), datetime) else m.get("created_at")
        out.append(m)
    return out


# ---------- Admin ----------
@api.get("/admin/stats")
async def admin_stats(_admin: dict = Depends(require_admin)):
    return {
        "users": await db.users.count_documents({}),
        "listings": await db.listings.count_documents({}),
        "purchases": await db.purchases.count_documents({}),
        "subscriptions": await db.subscriptions.count_documents({}),
        "pledges": await db.pledges.count_documents({}),
        "pending_listings": await db.listings.count_documents({"status": "pending"}),
    }


@api.get("/admin/listings")
async def admin_listings(_admin: dict = Depends(require_admin), status: Optional[str] = None):
    q = {}
    if status:
        q["status"] = status
    out = []
    async for d in db.listings.find(q, {"_id": 0}).sort([("created_at", -1)]):
        out.append(listing_doc_to_out(d))
    return out


@api.post("/admin/listings/{listing_id}/action")
async def admin_listing_action(listing_id: str, action: str, _admin: dict = Depends(require_admin)):
    if action not in ("approve", "reject", "remove"):
        raise HTTPException(400, "Invalid action")
    if action == "remove":
        await db.listings.delete_one({"listing_id": listing_id})
        return {"ok": True, "removed": True}
    status = "approved" if action == "approve" else "rejected"
    await db.listings.update_one({"listing_id": listing_id}, {"$set": {"status": status}})
    return {"ok": True, "status": status}


@api.get("/admin/users")
async def admin_users(_admin: dict = Depends(require_admin)):
    out = []
    async for u in db.users.find({}, {"_id": 0, "password_hash": 0}).sort([("created_at", -1)]):
        out.append(user_to_public(u))
    return out


@api.post("/admin/users/{user_id}/verify")
async def admin_verify(user_id: str, verified: bool = True, _admin: dict = Depends(require_admin)):
    await db.users.update_one({"user_id": user_id}, {"$set": {"verified": verified}})
    return {"ok": True}


# ---------- Health ----------
@api.get("/")
async def root():
    return {"ok": True, "service": "Nexora API"}


# ---------- Startup ----------
@app.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.listings.create_index("listing_id", unique=True)
    await db.listings.create_index("creator_id")
    await db.listings.create_index([("created_at", -1)])
    await db.purchases.create_index([("buyer_id", 1), ("listing_id", 1)])
    await db.subscriptions.create_index([("subscriber_id", 1), ("listing_id", 1)])
    await db.pledges.create_index("listing_id")
    await db.messages.create_index([("listing_id", 1), ("from_user_id", 1), ("to_user_id", 1)])

    # Seed admin
    admin_email = "admin@nexora.app"
    admin_pwd = "Admin@12345"
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "user_id": "user_admin000001",
            "email": admin_email,
            "name": "Nexora Admin",
            "password_hash": hash_pw(admin_pwd),
            "auth_provider": "email",
            "verified": True,
            "is_admin": True,
            "created_at": now_utc(),
        })
        logger.info("Seeded admin user")
    else:
        # Ensure is_admin
        await db.users.update_one({"email": admin_email}, {"$set": {"is_admin": True, "verified": True}})

    # Seed sample listings if none
    count = await db.listings.count_documents({})
    if count == 0:
        sample_creator_id = "user_admin000001"
        samples = [
            {
                "title": "AutoCart — AI Grocery Companion",
                "tagline": "Personalized weekly cart from your fridge",
                "description": "AutoCart uses computer vision and personal taste vectors to generate a weekly grocery list. Built with PyTorch + Expo.",
                "category": "AI/ML",
                "tech_stack": ["PyTorch", "FastAPI", "Expo"],
                "stage": "Prototype",
                "cover_image": "https://images.unsplash.com/photo-1763718528755-4bca23f82ac3?crop=entropy&cs=srgb&fm=jpg&w=1080&q=80",
                "buy_enabled": True, "buy_price": 4999,
                "subscribe_enabled": True, "subscribe_price": 299, "subscribe_perks": "Weekly model updates + private discord",
                "invest_enabled": True,
                "files_access": "GitHub: github.com/autocart/source\nDemo creds: demo@autocart.app / autocart123",
            },
            {
                "title": "GreenRoute — Campus EV Mapping",
                "tagline": "Crowdsourced EV charger network for colleges",
                "description": "An IoT + mobile project mapping student-built EV chargers across Tier-2 colleges. Hardware schematics included.",
                "category": "IoT",
                "tech_stack": ["ESP32", "React Native", "MongoDB"],
                "stage": "Built & Working",
                "cover_image": "https://images.unsplash.com/photo-1518314916381-77a37c2a49ae?crop=entropy&cs=srgb&fm=jpg&w=1080&q=80",
                "buy_enabled": True, "buy_price": 2999,
                "subscribe_enabled": False,
                "invest_enabled": True,
                "files_access": "Schematics: drive.google.com/sample\nFirmware repo: github.com/greenroute/fw",
            },
            {
                "title": "DormDeck — Roommate Match Engine",
                "tagline": "ML matchmaking for hostel allotment",
                "description": "Helps colleges allot dorm rooms via a fairness-aware ML pipeline. Already piloted in 2 campuses.",
                "category": "Web Dev",
                "tech_stack": ["Next.js", "Python", "Postgres"],
                "stage": "Looking for Funding",
                "cover_image": "https://images.unsplash.com/photo-1642552187855-388a77930fa8?crop=entropy&cs=srgb&fm=jpg&w=1080&q=80",
                "buy_enabled": False,
                "subscribe_enabled": True, "subscribe_price": 199, "subscribe_perks": "Monthly product memo",
                "invest_enabled": True,
            },
        ]
        for i, s in enumerate(samples):
            doc = {
                "listing_id": f"prj_seed_{i+1:03d}",
                "creator_id": sample_creator_id,
                "creator_name": "Nexora Admin",
                "creator_college": "IIT Demo",
                "creator_verified": True,
                "tech_stack": s.get("tech_stack", []),
                "team": [],
                "status": "approved",
                "buyers_count": 5 - i,
                "subscribers_count": 3,
                "pledges_total": float((3 - i) * 25000),
                "pledges_count": 2,
                "views": 50,
                "created_at": now_utc() - timedelta(days=i),
                **s,
            }
            await db.listings.insert_one(doc)
        logger.info("Seeded sample listings")


# Register router & middleware
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
