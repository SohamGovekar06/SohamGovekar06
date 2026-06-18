"""Nexora backend API tests — covers auth, listings CRUD, buy/subscribe/pledge,
messages, dashboards and admin endpoints."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL") or "https://innovate-fund-2.preview.emergentagent.com"
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@nexora.app"
ADMIN_PASSWORD = "Admin@12345"

state = {}


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# --- Auth ---
class TestAuth:
    def test_admin_login(self, s):
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["is_admin"] is True
        assert d["user"]["email"] == ADMIN_EMAIL
        state["admin_token"] = d["token"]
        state["admin_id"] = d["user"]["user_id"]

    def test_register_user(self, s):
        email = f"test_{uuid.uuid4().hex[:8]}@nexoratest.com"
        r = s.post(f"{API}/auth/register", json={"email": email, "password": "Pass@1234", "name": "TEST Creator"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["email"] == email
        state["creator_token"] = d["token"]
        state["creator_id"] = d["user"]["user_id"]
        state["creator_email"] = email

    def test_register_buyer(self, s):
        email = f"buyer_{uuid.uuid4().hex[:8]}@nexoratest.com"
        r = s.post(f"{API}/auth/register", json={"email": email, "password": "Pass@1234", "name": "TEST Buyer"})
        assert r.status_code == 200
        state["buyer_token"] = r.json()["token"]
        state["buyer_id"] = r.json()["user"]["user_id"]

    def test_login_invalid(self, s):
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_duplicate_register(self, s):
        r = s.post(f"{API}/auth/register",
                   json={"email": state["creator_email"], "password": "Pass@1234", "name": "x"})
        assert r.status_code == 400

    def test_me(self, s):
        r = s.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        assert r.json()["user_id"] == state["creator_id"]

    def test_me_no_token(self, s):
        r = s.get(f"{API}/auth/me")
        assert r.status_code == 401


# --- Profile ---
class TestProfile:
    def test_patch_profile(self, s):
        r = s.patch(f"{API}/profile",
                    headers={"Authorization": f"Bearer {state['creator_token']}"},
                    json={"college": "TEST College", "branch": "CSE", "grad_year": 2026, "bio": "TEST bio"})
        assert r.status_code == 200
        assert r.json()["college"] == "TEST College"
        assert r.json()["grad_year"] == 2026


# --- Listings ---
class TestListings:
    def test_create_listing(self, s):
        body = {
            "title": "TEST AI Listing", "tagline": "TEST tagline",
            "description": "TEST detailed description",
            "category": "AI/ML", "tech_stack": ["Python", "FastAPI"],
            "stage": "Prototype",
            "cover_image": "https://example.com/x.jpg",
            "buy_enabled": True, "buy_price": 1000,
            "subscribe_enabled": True, "subscribe_price": 99,
            "invest_enabled": True,
            "files_access": "TEST secret content",
        }
        r = s.post(f"{API}/listings", json=body,
                   headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["listing_id"].startswith("prj_")
        assert d["status"] == "approved"
        state["listing_id"] = d["listing_id"]

    def test_get_listings(self, s):
        r = s.get(f"{API}/listings")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        assert len(r.json()) >= 1

    def test_filters(self, s):
        r = s.get(f"{API}/listings", params={"category": "AI/ML"})
        assert r.status_code == 200
        for x in r.json():
            assert x["category"] == "AI/ML"

    def test_search_q(self, s):
        r = s.get(f"{API}/listings", params={"q": "TEST AI"})
        assert r.status_code == 200
        assert any(x["listing_id"] == state["listing_id"] for x in r.json())

    def test_sort_funded(self, s):
        r = s.get(f"{API}/listings", params={"sort": "funded"})
        assert r.status_code == 200

    def test_featured(self, s):
        r = s.get(f"{API}/listings/featured")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_get_listing_hides_files_for_non_buyer(self, s):
        r = s.get(f"{API}/listings/{state['listing_id']}",
                  headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200
        d = r.json()
        assert d["files_access"] is None
        assert d["has_access"] is False

    def test_get_listing_owner_sees_files(self, s):
        r = s.get(f"{API}/listings/{state['listing_id']}",
                  headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        assert r.json()["has_access"] is True
        assert r.json()["files_access"] == "TEST secret content"

    def test_patch_listing_owner(self, s):
        body = {
            "title": "TEST AI Listing v2", "tagline": "updated", "description": "desc",
            "category": "AI/ML", "tech_stack": ["Python"], "stage": "Prototype",
            "buy_enabled": True, "buy_price": 1500, "subscribe_enabled": True,
            "subscribe_price": 99, "invest_enabled": True,
            "files_access": "TEST secret content",
        }
        r = s.patch(f"{API}/listings/{state['listing_id']}", json=body,
                    headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        assert r.json()["title"] == "TEST AI Listing v2"

    def test_patch_listing_non_owner_forbidden(self, s):
        body = {"title": "x", "tagline": "x", "description": "x", "category": "AI/ML",
                "tech_stack": [], "stage": "Idea"}
        r = s.patch(f"{API}/listings/{state['listing_id']}", json=body,
                    headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 403


# --- Buy / Subscribe / Pledge ---
class TestPurchaseFlows:
    def test_cannot_buy_own(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/buy",
                   headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 400

    def test_buy(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/buy",
                   headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("status") == "paid" or d.get("already") is True

    def test_buy_unlocks_files(self, s):
        r = s.get(f"{API}/listings/{state['listing_id']}",
                  headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200
        assert r.json()["has_access"] is True
        assert r.json()["files_access"] == "TEST secret content"

    def test_buyers_count_incremented(self, s):
        r = s.get(f"{API}/listings/{state['listing_id']}")
        assert r.json()["buyers_count"] >= 1

    def test_cannot_subscribe_own(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/subscribe",
                   headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 400

    def test_subscribe(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/subscribe",
                   headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200
        d = r.json()
        assert d.get("status") == "active" or d.get("already") is True

    def test_pledge(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/pledge",
                   json={"amount": 5000, "message": "TEST interested"},
                   headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200
        d = r.json()
        assert d["amount"] == 5000
        # Listing increment + notification message to creator
        r2 = s.get(f"{API}/listings/{state['listing_id']}")
        assert r2.json()["pledges_total"] >= 5000
        assert r2.json()["pledges_count"] >= 1

    def test_pledge_negative_amount(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/pledge", json={"amount": -1},
                   headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 400

    def test_cannot_pledge_own(self, s):
        r = s.post(f"{API}/listings/{state['listing_id']}/pledge", json={"amount": 100},
                   headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 400


# --- Messages ---
class TestMessages:
    def test_send_message(self, s):
        r = s.post(f"{API}/messages",
                   json={"listing_id": state["listing_id"], "to_user_id": state["creator_id"],
                         "body": "TEST hello"},
                   headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200

    def test_threads(self, s):
        r = s.get(f"{API}/messages/threads",
                  headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        threads = r.json()
        # Creator should see thread with buyer (from pledge notif + message)
        assert any(t["other_user_id"] == state["buyer_id"] for t in threads)

    def test_thread_messages_ordering(self, s):
        r = s.get(f"{API}/messages/{state['listing_id']}/{state['buyer_id']}",
                  headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        msgs = r.json()
        # Ordering ascending
        timestamps = [m["created_at"] for m in msgs]
        assert timestamps == sorted(timestamps)
        assert len(msgs) >= 2


# --- Dashboards ---
class TestDashboards:
    def test_creator_dashboard(self, s):
        r = s.get(f"{API}/dashboard/creator",
                  headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        d = r.json()
        assert d["stats"]["total_listings"] >= 1
        assert d["stats"]["total_buyers"] >= 1
        assert d["stats"]["total_pledged"] >= 5000

    def test_backer_dashboard(self, s):
        r = s.get(f"{API}/dashboard/backer",
                  headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 200
        d = r.json()
        assert len(d["purchases"]) >= 1
        assert len(d["pledges"]) >= 1


# --- Admin ---
class TestAdmin:
    def test_admin_stats(self, s):
        r = s.get(f"{API}/admin/stats",
                  headers={"Authorization": f"Bearer {state['admin_token']}"})
        assert r.status_code == 200
        assert r.json()["users"] >= 2

    def test_admin_listings(self, s):
        r = s.get(f"{API}/admin/listings",
                  headers={"Authorization": f"Bearer {state['admin_token']}"})
        assert r.status_code == 200

    def test_admin_action_approve(self, s):
        r = s.post(f"{API}/admin/listings/{state['listing_id']}/action",
                   params={"action": "approve"},
                   headers={"Authorization": f"Bearer {state['admin_token']}"})
        assert r.status_code == 200
        assert r.json()["status"] == "approved"

    def test_admin_action_reject(self, s):
        r = s.post(f"{API}/admin/listings/{state['listing_id']}/action",
                   params={"action": "reject"},
                   headers={"Authorization": f"Bearer {state['admin_token']}"})
        assert r.status_code == 200
        # Re-approve for further tests
        s.post(f"{API}/admin/listings/{state['listing_id']}/action",
               params={"action": "approve"},
               headers={"Authorization": f"Bearer {state['admin_token']}"})

    def test_admin_users(self, s):
        r = s.get(f"{API}/admin/users",
                  headers={"Authorization": f"Bearer {state['admin_token']}"})
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_verify_user(self, s):
        r = s.post(f"{API}/admin/users/{state['creator_id']}/verify", params={"verified": True},
                   headers={"Authorization": f"Bearer {state['admin_token']}"})
        assert r.status_code == 200
        r2 = s.get(f"{API}/users/{state['creator_id']}")
        assert r2.json()["verified"] is True

    def test_admin_required(self, s):
        r = s.get(f"{API}/admin/stats",
                  headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 403


# --- Cleanup ---
class TestZCleanup:
    def test_delete_listing_non_owner(self, s):
        r = s.delete(f"{API}/listings/{state['listing_id']}",
                     headers={"Authorization": f"Bearer {state['buyer_token']}"})
        assert r.status_code == 403

    def test_delete_listing_owner(self, s):
        r = s.delete(f"{API}/listings/{state['listing_id']}",
                     headers={"Authorization": f"Bearer {state['creator_token']}"})
        assert r.status_code == 200
        r2 = s.get(f"{API}/listings/{state['listing_id']}")
        assert r2.status_code == 404
