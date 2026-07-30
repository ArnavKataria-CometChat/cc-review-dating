"""Own-profile management (member onboarding/edit)."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_member
from ..models import Profile, User
from ..schemas import ProfileOut, ProfileUpdate

router = APIRouter(tags=["profile"])


@router.get("/profile", response_model=ProfileOut)
def get_my_profile(user: User = Depends(require_member), db: Session = Depends(get_db)):
    if user.profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No profile yet")
    return user.profile


@router.put("/profile", response_model=ProfileOut)
def update_my_profile(
    body: ProfileUpdate,
    user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    profile = user.profile
    if profile is None:
        profile = Profile(user_id=user.id, display_name=user.name, age=body.age or 18)
        db.add(profile)

    if body.display_name is not None:
        profile.display_name = body.display_name
    if body.age is not None:
        profile.age = body.age
    if body.bio is not None:
        profile.bio = body.bio
    if body.prefs is not None:
        profile.prefs = body.prefs

    db.commit()
    db.refresh(profile)
    return profile
