"""Support routes — account help queue and limited account view."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_support
from ..models import Report, ReportStatus, User
from ..schemas import ReportOut, UserOut

router = APIRouter(prefix="/support", tags=["support"])


@router.get("/queue", response_model=list[ReportOut])
def help_queue(actor: User = Depends(require_support), db: Session = Depends(get_db)):
    """Reports support can assist on — escalated/reviewing items surface here."""
    stmt = (
        select(Report)
        .where(Report.status.in_([ReportStatus.reviewing, ReportStatus.escalated]))
        .order_by(Report.created_at.desc())
    )
    return list(db.scalars(stmt))


@router.get("/accounts/{user_id}", response_model=UserOut)
def limited_account_view(
    user_id: int, actor: User = Depends(require_support), db: Session = Depends(get_db)
):
    """Limited account view — identity + status only (no swipe history)."""
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return target
