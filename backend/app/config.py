import getpass

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Portfolio Management API"
    api_prefix: str = "/api/v1"
    database_url: str = f"postgresql+asyncpg://{getpass.getuser()}@localhost:5432/postgres"
    cors_origins: str = "http://localhost:4200"


settings = Settings()
