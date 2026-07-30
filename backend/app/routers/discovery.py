"""Discovery deck — the swipe candidates for the signed-in member."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_member
from ..models import Block, Like, Match, Profile, Role, User
from ..schemas import DiscoveryCard

router = APIRouter(tags=["discovery"])


@router.get("/discovery", response_model=list[DiscoveryCard])
def discovery(
    user: User = Depends(require_member),
    db: Session = Depends(get_db),
    limit: int = Query(default=20, ge=1, le=100),
):
    """Members not yet acted on, not blocked (either direction), not already matched."""
    already_liked = {
        row for row in db.scalars(select(Like.to_user_id).where(Like.from_user_id == user.id))
    }
    blocked = set()
    for b_from, b_to in db.execute(
        select(Block.user_id, Block.blocked_user_id).where(
            (Block.user_id == user.id) | (Block.blocked_user_id == user.id)
        )
    ):
        blocked.add(b_to if b_from == user.id else b_from)

    matched = set()
    for m in db.scalars(
        select(Match).where((Match.user_a_id == user.id) | (Match.user_b_id == user.id))
    ):
        matched.add(m.user_b_id if m.user_a_id == user.id else m.user_a_id)

    excluded = already_liked | blocked | matched | {user.id}

    stmt = (
        select(Profile)
        .join(User, User.id == Profile.user_id)
        .where(User.role == Role.member, Profile.user_id.notin_(excluded))
        .order_by(Profile.user_id)
        .limit(limit)
    )
    return [
        DiscoveryCard(
            user_id=p.user_id,
            display_name=p.display_name,
            age=p.age,
            bio=p.bio,
            photos=p.photos,
            prefs=p.prefs,
        )
        for p in db.scalars(stmt)
    ]
