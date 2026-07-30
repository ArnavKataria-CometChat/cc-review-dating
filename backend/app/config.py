"""Environment-based configuration.

All secrets come from the environment (see .env.example). Never hard-code
production secrets here — the defaults below are development-only placeholders.
"""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # App
    app_name: str = "Dating App API"
    environment: str = "development"

    # Auth — OVERRIDE jwt_secret in any non-dev deployment.
    jwt_secret: str = "dev-only-insecure-change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    # Database
    database_url: str = "sqlite:///./dating.db"

    # Seeding
    seed_on_startup: bool = True
    reset_db_on_startup: bool = True  # demo: rebuild deterministic dataset each boot
    demo_password: str = "Passw0rd!"

    # --- CometChat (Phase B) ---
    # Read from the environment; never hard-code. Clients receive only
    # `app_id` + `region` (+ a backend-minted auth token) — the REST API key is
    # SERVER-ONLY and used here to provision users, mint tokens, and manage groups.
    cometchat_app_id: str = ""
    cometchat_region: str = ""
    cometchat_auth_key: str = ""  # dev-only; not used server-side
    cometchat_rest_api_key: str = ""  # fullAccess REST key — server-only secret

    @property
    def cometchat_configured(self) -> bool:
        """True when the server has everything needed to call the REST API."""
        return bool(self.cometchat_app_id and self.cometchat_region and self.cometchat_rest_api_key)

    @property
    def cometchat_base_url(self) -> str:
        """Chat REST API base, e.g. https://<appId>.api-<region>.cometchat.io/v3"""
        return f"https://{self.cometchat_app_id}.api-{self.cometchat_region}.cometchat.io/v3"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
