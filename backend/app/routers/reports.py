"""Member-filed reports and blocks."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import cometchat
from ..database import get_db
from ..deps import require_member
from ..models import Block, Report, User
from ..schemas import BlockOut, BlockRequest, ReportOut, ReportRequest
from ..services import revoke_match_between

router = APIRouter(tags=["safety"])


@router.post("/reports", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def create_report(
    body: ReportRequest,
    user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    if body.target_user_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot report yourself")
    if db.get(User, body.target_user_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Target user not found")

    report = Report(
        target_user_id=body.target_user_id,
        reporter_id=user.id,
        reason=body.reason,
        evidence_ref=body.evidence_ref,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.post("/blocks", response_model=BlockOut, status_code=status.HTTP_201_CREATED)
def create_block(
    body: BlockRequest,
    user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    """Blocking revokes any match with that user (Phase B: chat + calling too)."""
    if body.blocked_user_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot block yourself")
    if db.get(User, body.blocked_user_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Target user not found")

    existing = (
        db.query(Block)
        .filter(Block.user_id == user.id, Block.blocked_user_id == body.blocked_user_id)
        .first()
    )
    if existing:
        return existing

    blocked = db.get(User, body.blocked_user_id)
    block = Block(user_id=user.id, blocked_user_id=body.blocked_user_id)
    db.add(block)
    revoke_match_between(db, user.id, body.blocked_user_id)
    db.commit()
    db.refresh(block)
    # Block revokes chat + calling in CometChat too (symmetric, both directions).
    if blocked is not None:
        cometchat.revoke_pair(user, blocked)
    return block
