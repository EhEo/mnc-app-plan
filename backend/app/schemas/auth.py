# BMS 인증 스키마
from typing import Optional
from pydantic import BaseModel


class LoginRequest(BaseModel):
    login_id: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class UserResponse(BaseModel):
    id: int
    login_id: str
    name: str
    dept: Optional[str] = None
    role: str
    is_active: bool

    model_config = {"from_attributes": True}


class CreateUserRequest(BaseModel):
    login_id: str
    password: str
    name: str
    dept: Optional[str] = None
    role: str
