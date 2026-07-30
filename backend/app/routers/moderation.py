"""Moderator routes — report queue, member detail, warn/suspend, photo review."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import cometchat
from ..database import get_db
from ..deps import require_moderator
from ..models import AuditLog, Profile, Report, ReportStatus, Role, User, UserStatus
from ..schemas import (
    MeOut,
    ModerationAction,
    ProfileOut,
    ReportOut,
    ReportStatusUpdate,
    UserOut,
)

router = APIRouter(prefix="/moderation", tags=["moderation"])


@router.get("/reports", response_model=list[ReportOut])
def report_queue(
    actor: User = Depends(require_moderator),
    db: Session = Depends(get_db),
    status_filter: ReportStatus | None = Query(default=None, alias="status"),
):
    stmt = select(Report).order_by(Report.created_at.desc())
    if status_filter is not None:
        stmt = stmt.where(Report.status == status_filter)
    return list(db.scalars(stmt))


@router.get("/members/{user_id}", response_model=MeOut)
def member_detail(
    user_id: int, actor: User = Depends(require_moderator), db: Session = Depends(get_db)
):
    """Profile + reported content context for moderation decisions."""
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return target


@router.patch("/reports/{report_id}", response_model=ReportOut)
def update_report_status(
    report_id: int,
    body: ReportStatusUpdate,
    actor: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    report = db.get(Report, report_id)
    if report is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Report not found")
    report.status = body.status
    db.add(
        AuditLog(
            actor_id=actor.id,
            action="report.status",
            target=f"report:{report_id}",
            detail=body.status.value,
        )
    )
    db.commit()
    db.refresh(report)
    _sync_escalation_group(db, report)
    return report


def _sync_escalation_group(db: Session, report: Report) -> None:
    """Open/close the CometChat staff-only review group as a report escalates/resolves.

    The group holds moderators + support + admins only — NEVER the reported member or
    reporter — preserving the dating privacy model (escalation creates no member↔member
    conversation).
    """
    if report.status is ReportStatus.escalated:
        staff = list(
            db.scalars(
                select(User)
                .where(User.role.in_([Role.moderator, Role.support, Role.admin]))
                .order_by(User.role, User.id)
            )
        )
        cometchat.open_report_group(report.id, staff)
    elif report.status in (ReportStatus.resolved, ReportStatus.dismissed):
        cometchat.close_report_group(report.id)


@router.post("/members/{user_id}/warn", response_model=UserOut)
def warn_member(
    user_id: int,
    body: ModerationAction,
    actor: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    target = _member_or_404(db, user_id)
    target.status = UserStatus.warned
    db.add(AuditLog(actor_id=actor.id, action="member.warn", target=f"user:{user_id}", detail=body.reason))
    db.commit()
    db.refresh(target)
    return target


@router.post("/members/{user_id}/suspend", response_model=UserOut)
def suspend_member(
    user_id: int,
    body: ModerationAction,
    actor: User = Depends(require_moderator),
    db: Session = Depends(get_db),
):
    target = _member_or_404(db, user_id)
    target.status = UserStatus.suspended
    db.add(AuditLog(actor_id=actor.id, action="member.suspend", target=f"user:{user_id}", detail=body.reason))
    db.commit()
    db.refresh(target)
    return target


@router.get("/photos/pending", response_model=list[ProfileOut])
def photos_pending_review(
    actor: User = Depends(require_moderator), db: Session = Depends(get_db)
):
    """Profile photo review queue. (Baseline: profiles carry no people-photos — see README.)"""
    return list(db.scalars(select(Profile).where(Profile.photos != []).order_by(Profile.user_id)))


def _member_or_404(db: Session, user_id: int) -> User:
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return target
