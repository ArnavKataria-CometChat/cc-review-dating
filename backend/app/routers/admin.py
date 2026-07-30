"""Admin routes — settings, staff management, full audit."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_admin
from ..models import AuditLog, Match, Report, ReportStatus, Role, User
from ..schemas import AuditOut, SettingsOut, UserOut
from ..config import settings as app_settings

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/settings", response_model=SettingsOut)
def get_settings(actor: User = Depends(require_admin), db: Session = Depends(get_db)):
    return SettingsOut(
        app_name=app_settings.app_name,
        environment=app_settings.environment,
        total_users=db.scalar(select(func.count(User.id))) or 0,
        total_matches=db.scalar(select(func.count(Match.id))) or 0,
        open_reports=db.scalar(
            select(func.count(Report.id)).where(Report.status == ReportStatus.open)
        )
        or 0,
    )


@router.get("/staff", response_model=list[UserOut])
def list_staff(actor: User = Depends(require_admin), db: Session = Depends(get_db)):
    stmt = select(User).where(
        User.role.in_([Role.moderator, Role.support, Role.admin])
    ).order_by(User.role, User.id)
    return list(db.scalars(stmt))


@router.patch("/staff/{user_id}/role", response_model=UserOut)
def change_role(
    user_id: int,
    role: Role,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin manages moderators/support — promote/demote roles."""
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    old = target.role.value
    target.role = role
    db.add(
        AuditLog(
            actor_id=actor.id,
            action="staff.role",
            target=f"user:{user_id}",
            detail=f"{old} -> {role.value}",
        )
    )
    db.commit()
    db.refresh(target)
    return target


@router.get("/audit", response_model=list[AuditOut])
def audit_log(actor: User = Depends(require_admin), db: Session = Depends(get_db)):
    return list(db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(200)))
