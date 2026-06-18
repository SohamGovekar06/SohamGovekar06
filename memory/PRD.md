# Nexora — Product Requirements (MVP)

## Overview
Nexora is a marketplace where engineering students and alumni list projects/ideas and other users can Buy outright, Subscribe monthly, or Pledge investment interest.

Tagline: "Where Student Innovation Meets Opportunity"

## Stack
- Backend: FastAPI + MongoDB (motor), JWT auth + Emergent-managed Google Auth
- Frontend: Expo (React Native) with expo-router file-based routing
- Payments: Razorpay (MOCKED in MVP)
- File uploads: URL-based; Cloudinary planned

## Roles
- Single account doubles as Creator (lists projects) and Backer (buys/subscribes/pledges)
- Admin: hardcoded `admin@nexora.app / Admin@12345` (seeded on boot)

## Implemented features
1. Auth: email/password register & login, Google sign-in (Emergent), JWT/Bearer in expo-secure-store / localStorage
2. Profile: name, photo URL, college, branch, grad year, bio, LinkedIn, GitHub. Admin can toggle verified flag.
3. Listings CRUD: title, tagline, description, category, tech stack, stage, cover image URL, demo video URL, team. Buy/Subscribe/Invest toggles. Files & Access content locked until purchase.
4. Discovery: searchable feed, category & stage chips, sort by newest/popular/funded, featured hero.
5. Buy (mock Razorpay): payment record, increments buyers count, unlocks Files & Access.
6. Subscribe (mock Razorpay): monthly subscription record, subscribers count, perks displayed.
7. Pledge (Invest): pledge record + amount + message; auto-notifies creator via inbox; clearly labeled as expression of interest.
8. Dashboards: creator (listings/buyers/subs/pledges + stats) and backer (purchases/subs/pledges).
9. Messaging: thread between any two users per listing, plus inquiry button on details.
10. Admin: stats panel, approve/reject/remove listings, verify/unverify users.

## Routes
- /api/auth/{register,login,google,me,logout}, /api/profile, /api/users/{id}
- /api/listings (CRUD + filters + featured), /api/listings/{id}/{buy,subscribe,pledge}
- /api/dashboard/{creator,backer}
- /api/messages, /api/messages/threads, /api/messages/{listing}/{peer}
- /api/admin/{stats,listings,users}, action & verify endpoints

## Smart enhancement
- Pledges from backers automatically post a "system message" into the creator's inbox so conversations start naturally — improving conversion from interest -> deal closure.

## Mocked / Pending
- Razorpay (MOCKED): plug real keys to enable. Replace `provider: mock` in /buy and /subscribe.
- Cloudinary uploads (planned): currently URL-based cover images and pitch decks.
