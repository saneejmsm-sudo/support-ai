from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    redis_url: str
    secret_key: str = "dev-secret-change-me"
    anthropic_api_key: str = ""
    relevance_threshold: float = 0.6

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()