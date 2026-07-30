"""Matches list + detail. Chat/calls (Phase B) are gated on `chat_unlocked`."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import cometchat
from ..database import get_db
from ..deps import require_member
from ..models import Match, User
from ..schemas import MatchOut
from ..services import chat_unlocked, revoke_match_between

router = APIRouter(tags=["matches"])


def _to_out(db: Session, me_id: int, m: Match) -> MatchOut:
    other_id = m.user_b_id if m.user_a_id == me_id else m.user_a_id
    other = db.get(User, other_id)
    other_name = other.profile.display_name if other and other.profile else (other.name if other else "Unknown")
    return MatchOut(
        id=m.id,
        other_user_id=other_id,
        other_display_name=other_name,
        created_at=m.created_at,
        active=m.active,
        chat_unlocked=chat_unlocked(db, me_id, other_id),
    )


@router.get("/matches", response_model=list[MatchOut])
def list_matches(user: User = Depends(require_member), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Match)
        .where((Match.user_a_id == user.id) | (Match.user_b_id == user.id))
        .order_by(Match.created_at.desc())
    )
    return [_to_out(db, user.id, m) for m in rows]


@router.get("/matches/{match_id}", response_model=MatchOut)
def get_match(match_id: int, user: User = Depends(require_member), db: Session = Depends(get_db)):
    m = db.get(Match, match_id)
    if m is None or user.id not in (m.user_a_id, m.user_b_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Match not found")
    return _to_out(db, user.id, m)


@router.post("/matches/{match_id}/unmatch", status_code=status.HTTP_204_NO_CONTENT)
def unmatch(match_id: int, user: User = Depends(require_member), db: Session = Depends(get_db)):
    """Unmatch revokes the pairing — Phase B: this tears down chat + calling."""
    m = db.get(Match, match_id)
    if m is None or user.id not in (m.user_a_id, m.user_b_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Match not found")
    other_id = m.user_b_id if m.user_a_id == user.id else m.user_a_id
    other = db.get(User, other_id)
    revoke_match_between(db, user.id, other_id)
    db.commit()
    # Tear down chat + calling in CometChat: block both directions so a just-revoked
    # pair cannot message or start/continue a call.
    if other is not None:
        cometchat.revoke_pair(user, other)
