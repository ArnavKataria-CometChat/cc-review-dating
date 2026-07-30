"""Domain services — matching, gating, blocking.

This module holds the rules that Phase B (chat/calling) will build on top of.
The gating helpers (`is_blocked`, `chat_unlocked`) are the seams: a conversation
or call may exist ONLY where `chat_unlocked` returns True for a member pair.
"""
from __future__ import annotations

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from .models import Block, Like, LikeKind, Match, Role, User


def canonical_pair(a: int, b: int) -> tuple[int, int]:
    return (a, b) if a < b else (b, a)


def is_blocked(db: Session, a: int, b: int) -> bool:
    """True if either user has blocked the other (block is symmetric for gating)."""
    stmt = select(Block).where(
        or_(
            and_(Block.user_id == a, Block.blocked_user_id == b),
            and_(Block.user_id == b, Block.blocked_user_id == a),
        )
    )
    return db.scalar(stmt) is not None


def find_match(db: Session, a: int, b: int) -> Match | None:
    lo, hi = canonical_pair(a, b)
    return db.scalar(select(Match).where(Match.user_a_id == lo, Match.user_b_id == hi))


def chat_unlocked(db: Session, a: int, b: int) -> bool:
    """Phase B gate: chat/calls exist ONLY for an active match between members, not blocked.

    Both users must be members (staff never chat with members as part of dating).
    """
    ua, ub = db.get(User, a), db.get(User, b)
    if ua is None or ub is None:
        return False
    if ua.role is not Role.member or ub.role is not Role.member:
        return False
    if is_blocked(db, a, b):
        return False
    match = find_match(db, a, b)
    return bool(match and match.active)


def record_like_and_maybe_match(
    db: Session, from_user_id: int, to_user_id: int, kind: LikeKind
) -> Match | None:
    """Upsert a like/pass. If it completes a mutual like, create (or reactivate) a Match."""
    existing = db.scalar(
        select(Like).where(Like.from_user_id == from_user_id, Like.to_user_id == to_user_id)
    )
    if existing:
        existing.kind = kind
    else:
        db.add(Like(from_user_id=from_user_id, to_user_id=to_user_id, kind=kind))

    if kind is not LikeKind.like:
        db.flush()
        return None

    # Mutual like check.
    reciprocal = db.scalar(
        select(Like).where(
            Like.from_user_id == to_user_id,
            Like.to_user_id == from_user_id,
            Like.kind == LikeKind.like,
        )
    )
    if reciprocal is None:
        db.flush()
        return None

    # Do not (re)create a match across a block.
    if is_blocked(db, from_user_id, to_user_id):
        db.flush()
        return None

    lo, hi = canonical_pair(from_user_id, to_user_id)
    match = db.scalar(select(Match).where(Match.user_a_id == lo, Match.user_b_id == hi))
    if match is None:
        match = Match(user_a_id=lo, user_b_id=hi, active=True)
        db.add(match)
    else:
        match.active = True
    db.flush()
    return match


def revoke_match_between(db: Session, a: int, b: int) -> None:
    """Deactivate a match (block/unmatch). Phase B: this revokes chat + calling."""
    match = find_match(db, a, b)
    if match is not None:
        match.active = False
        db.flush()
