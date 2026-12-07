from fastapi import Depends, HTTPException
from app.api.auth import get_current_user
from app.core.redis_client import redis_client


def rate_limit(name: str, limit: int, window: int = 60):
    def checker(user=Depends(get_current_user)):
        key = f"rl:{name}:{user.id}"
        count = redis_client.incr(key)
        if count == 1:
            redis_client.expire(key, window)
        if count > limit:
            raise HTTPException(status_code=429, detail="Too many requests, please slow down")
        return user

    return checker