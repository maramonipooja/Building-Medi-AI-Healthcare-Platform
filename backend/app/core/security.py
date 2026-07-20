from datetime import datetime, timedelta, timezone
from typing import Any, Union
from jose import jwt
import hashlib
import os
from app.core.config import settings

def get_password_hash(password: str) -> str:
    # Use standard PBKDF2 with SHA256 (safe, zero external dependencies, robust)
    salt = os.urandom(16).hex()
    iterations = 100000
    key = hashlib.pbkdf2_hmac(
        'sha256', 
        password.encode('utf-8'), 
        salt.encode('utf-8'), 
        iterations
    )
    return f"pbkdf2_sha256${iterations}${salt}${key.hex()}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        if not hashed_password.startswith("pbkdf2_sha256$"):
            # Fallback/Migration support for older plain text or bcrypt if any
            return False
        parts = hashed_password.split("$")
        if len(parts) != 4:
            return False
        _, iterations_str, salt, key_hex = parts
        iterations = int(iterations_str)
        
        test_key = hashlib.pbkdf2_hmac(
            'sha256', 
            plain_password.encode('utf-8'), 
            salt.encode('utf-8'), 
            iterations
        )
        return test_key.hex() == key_hex
    except Exception:
        return False

def create_access_token(subject: Union[str, Any], expires_delta: Union[timedelta, None] = None) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {"exp": expire, "sub": str(subject)}
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt
