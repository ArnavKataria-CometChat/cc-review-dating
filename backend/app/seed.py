"""Deterministic demo seed — runs on startup so no screen is ever empty.

Guarantees (see product spec):
  * >= 20 users spread across ALL roles (24 members + 3 moderators + 3 support + 2 admin).
  * >= 20 of the primary domain entity (24 profiles, 23+ matches).
  * relational data wired: likes, reports, blocks, audit log.
  * NO people-photos: every profile's `photos` is empty; clients render initials.
Fixed ids / fixed ordering — identical dataset on every boot.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .models import (
    AuditLog,
    Block,
    Like,
    LikeKind,
    Match,
    Profile,
    Report,
    ReportStatus,
    Role,
    User,
    UserStatus,
)
from .security import hash_password
from .services import canonical_pair

# Well-known demo logins shown on the login screen (shared password from settings).
DEMO_LOGINS = {
    Role.member: "member@demo.dev",
    Role.moderator: "moderator@demo.dev",
    Role.support: "support@demo.dev",
    Role.admin: "admin@demo.dev",
}

# (id, name, email, age, bio, prefs)
_MEMBERS = [
    (1, "Ava Bennett", "member@demo.dev", 29, "Coffee snob, trail runner, aspiring potter.", {"seeking": "long-term", "distance_km": 25, "age_range": [27, 36]}),
    (2, "Liam Carter", "liam@demo.dev", 31, "Jazz on vinyl and weekend hikes.", {"seeking": "long-term", "distance_km": 30, "age_range": [26, 34]}),
    (3, "Maya Patel", "maya@demo.dev", 27, "Bookstore wanderer. Ask me about sci-fi.", {"seeking": "friends-first", "distance_km": 15, "age_range": [26, 33]}),
    (4, "Noah Kim", "noah@demo.dev", 33, "Chef by trade, gardener by choice.", {"seeking": "long-term", "distance_km": 40, "age_range": [28, 38]}),
    (5, "Sofia Rossi", "sofia@demo.dev", 26, "Climber, cyclist, dog aunt.", {"seeking": "casual", "distance_km": 20, "age_range": [25, 32]}),
    (6, "Ethan Wright", "ethan@demo.dev", 30, "Board games and bad puns.", {"seeking": "long-term", "distance_km": 25, "age_range": [27, 35]}),
    (7, "Chloe Nguyen", "chloe@demo.dev", 28, "Film photographer chasing golden hour.", {"seeking": "long-term", "distance_km": 18, "age_range": [27, 34]}),
    (8, "Marcus Johnson", "marcus@demo.dev", 34, "Marathoner. Terrible at karaoke, great at brunch.", {"seeking": "long-term", "distance_km": 35, "age_range": [29, 39]}),
    (9, "Isabella Garcia", "isabella@demo.dev", 25, "Salsa dancer and future vet.", {"seeking": "friends-first", "distance_km": 22, "age_range": [24, 31]}),
    (10, "Oliver Brown", "oliver@demo.dev", 32, "Rock climbing and homemade pizza.", {"seeking": "long-term", "distance_km": 28, "age_range": [27, 36]}),
    (11, "Emma Davis", "emma@demo.dev", 29, "Yoga at dawn, tacos at midnight.", {"seeking": "casual", "distance_km": 15, "age_range": [27, 34]}),
    (12, "Lucas Martin", "lucas@demo.dev", 35, "Woodworker and amateur astronomer.", {"seeking": "long-term", "distance_km": 45, "age_range": [30, 40]}),
    (13, "Amelia Clark", "amelia@demo.dev", 27, "Barista who paints on weekends.", {"seeking": "long-term", "distance_km": 20, "age_range": [26, 33]}),
    (14, "James Lee", "james@demo.dev", 31, "Cyclist, coder, cold-brew enthusiast.", {"seeking": "long-term", "distance_km": 30, "age_range": [27, 35]}),
    (15, "Harper Lewis", "harper@demo.dev", 26, "Museum dates > dinner dates.", {"seeking": "friends-first", "distance_km": 16, "age_range": [25, 32]}),
    (16, "Benjamin Hall", "benjamin@demo.dev", 33, "Sailing, spreadsheets, and stand-up comedy.", {"seeking": "long-term", "distance_km": 38, "age_range": [28, 37]}),
    (17, "Mia Young", "mia@demo.dev", 28, "Plant mom with too many succulents.", {"seeking": "long-term", "distance_km": 19, "age_range": [27, 34]}),
    (18, "Henry Walker", "henry@demo.dev", 30, "Trail maps and travel stamps.", {"seeking": "casual", "distance_km": 26, "age_range": [26, 34]}),
    (19, "Ella Hernandez", "ella@demo.dev", 25, "Foodie, festival-goer, forever curious.", {"seeking": "friends-first", "distance_km": 21, "age_range": [24, 31]}),
    (20, "Alexander King", "alex@demo.dev", 34, "Runner, reader, reluctant morning person.", {"seeking": "long-term", "distance_km": 33, "age_range": [29, 38]}),
    (21, "Grace Scott", "grace@demo.dev", 27, "Cellist and weekend baker.", {"seeking": "long-term", "distance_km": 17, "age_range": [26, 33]}),
    (22, "Daniel Adams", "daniel@demo.dev", 32, "Surf when I can, code when I can't.", {"seeking": "casual", "distance_km": 29, "age_range": [27, 35]}),
    (23, "Zoe Turner", "zoe@demo.dev", 26, "Improv, indie films, iced coffee.", {"seeking": "friends-first", "distance_km": 14, "age_range": [25, 32]}),
    (24, "Samuel Baker", "samuel@demo.dev", 31, "Board-game host and part-time DJ.", {"seeking": "long-term", "distance_km": 31, "age_range": [27, 35]}),
]

# (id, name, email, role)
_STAFF = [
    (25, "Morgan Reyes", "moderator@demo.dev", Role.moderator),
    (26, "Priya Shah", "priya.mod@demo.dev", Role.moderator),
    (27, "Derek Owens", "derek.mod@demo.dev", Role.moderator),
    (28, "Sam Rivera", "support@demo.dev", Role.support),
    (29, "Nadia Osei", "nadia.support@demo.dev", Role.support),
    (30, "Tomás Ruiz", "tomas.support@demo.dev", Role.support),
    (31, "Alex Chen", "admin@demo.dev", Role.admin),
    (32, "Robin Fisher", "robin.admin@demo.dev", Role.admin),
]

# Mutual-like pairs -> Matches (>= 20). Canonical (low, high) ordering.
_MATCH_PAIRS = [
    (1, 2), (1, 5), (1, 9), (1, 14), (2, 3), (3, 4), (4, 5), (5, 6),
    (6, 7), (7, 8), (8, 9), (9, 10), (10, 11), (11, 12), (12, 13),
    (13, 14), (14, 15), (15, 16), (16, 17), (17, 18), (18, 19),
    (19, 20), (20, 21), (21, 22), (22, 23), (23, 24),
]

# Pending one-directional likes (no reciprocation yet) — populate "likes you" state.
_PENDING_LIKES = [(3, 1), (7, 1), (11, 2), (20, 24), (16, 21)]

# (target_user_id, reporter_id, reason, evidence_ref, status)
_REPORTS = [
    (6, 2, "Inappropriate photo in profile", "evidence/rep-1001", ReportStatus.open),
    (12, 5, "Harassment in messages", "evidence/rep-1002", ReportStatus.reviewing),
    (18, 9, "Spam / promotional links", "evidence/rep-1003", ReportStatus.escalated),
    (4, 7, "Fake profile suspicion", "evidence/rep-1004", ReportStatus.open),
    (22, 13, "Offensive language", "evidence/rep-1005", ReportStatus.resolved),
    (8, 3, "Underage suspicion", "evidence/rep-1006", ReportStatus.escalated),
    (15, 20, "Unsolicited contact after unmatch", "evidence/rep-1007", ReportStatus.reviewing),
    (10, 6, "Scam / financial request", "evidence/rep-1008", ReportStatus.open),
    (24, 19, "Hate speech", "evidence/rep-1009", ReportStatus.escalated),
    (2, 11, "Impersonation", "evidence/rep-1010", ReportStatus.dismissed),
    (17, 14, "Threatening behavior", "evidence/rep-1011", ReportStatus.reviewing),
    (5, 16, "Inappropriate messages", "evidence/rep-1012", ReportStatus.open),
]

# Blocks (blocker -> blocked).
_BLOCKS = [
    (2, 18), (5, 22), (9, 12), (3, 6), (14, 8), (20, 24),
]

# Seed audit entries (actor_id, action, target, detail).
_AUDIT = [
    (25, "report.status", "report:3", "escalated"),
    (25, "member.warn", "user:22", "Offensive language — first warning"),
    (31, "staff.role", "user:27", "member -> moderator"),
    (26, "member.suspend", "user:8", "Pending age verification"),
    (31, "report.status", "report:5", "resolved"),
]


def seed(db: Session) -> None:
    if db.scalar(select(User.id).limit(1)) is not None:
        return  # already seeded

    pw = hash_password(settings.demo_password)

    for uid, name, email, age, bio, prefs in _MEMBERS:
        db.add(User(id=uid, role=Role.member, name=name, email=email.lower(), password_hash=pw))
        db.add(
            Profile(
                user_id=uid,
                display_name=name.split(" ")[0],
                age=age,
                bio=bio,
                photos=[],  # no people-photos by design
                prefs=prefs,
            )
        )

    for uid, name, email, role in _STAFF:
        db.add(User(id=uid, role=role, name=name, email=email.lower(), password_hash=pw))

    db.flush()

    # Matches + their underlying mutual likes.
    for a, b in _MATCH_PAIRS:
        lo, hi = canonical_pair(a, b)
        db.add(Like(from_user_id=a, to_user_id=b, kind=LikeKind.like))
        db.add(Like(from_user_id=b, to_user_id=a, kind=LikeKind.like))
        db.add(Match(user_a_id=lo, user_b_id=hi, active=True))

    for frm, to in _PENDING_LIKES:
        db.add(Like(from_user_id=frm, to_user_id=to, kind=LikeKind.like))

    for target, reporter, reason, ev, st in _REPORTS:
        db.add(
            Report(
                target_user_id=target,
                reporter_id=reporter,
                reason=reason,
                evidence_ref=ev,
                status=st,
            )
        )

    db.flush()

    # Blocks revoke any existing match between the pair (mirrors runtime behavior).
    for blocker, blocked in _BLOCKS:
        db.add(Block(user_id=blocker, blocked_user_id=blocked))
        lo, hi = canonical_pair(blocker, blocked)
        match = db.scalar(select(Match).where(Match.user_a_id == lo, Match.user_b_id == hi))
        if match is not None:
            match.active = False

    for actor, action, target, detail in _AUDIT:
        db.add(AuditLog(actor_id=actor, action=action, target=target, detail=detail))

    db.commit()
