"""Likes / passes — a mutual like creates a Match."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import cometchat
from ..database import get_db
from ..deps import require_member
from ..models import Role, User
from ..schemas import LikeRequest, LikeResult
from ..services import is_blocked, record_like_and_maybe_match

router = APIRouter(tags=["likes"])


@router.post("/likes", response_model=LikeResult)
def post_like(
    body: LikeRequest,
    user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    if body.to_user_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot like yourself")

    target = db.get(User, body.to_user_id)
    if target is None or target.role is not Role.member:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Target member not found")

    if is_blocked(db, user.id, body.to_user_id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Cannot like a blocked user")

    match = record_like_and_maybe_match(db, user.id, body.to_user_id, body.kind)
    db.commit()
    if match is not None:
        # Mutual match unlocks 1:1 chat + calling — ensure a prior block (from a
        # previous unmatch) is cleared so the CometChat conversation works again.
        cometchat.restore_pair(user, target)
    return LikeResult(
        recorded=True,
        matched=match is not None,
        match_id=match.id if match else None,
    )
