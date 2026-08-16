from pydantic import BaseModel, EmailStr, Field
class RegisterRequest(BaseModel):
    email: EmailStr; password: str = Field(min_length=8); full_name: str = Field(min_length=2, max_length=120); role: str = Field(default="patient", pattern="^(patient|doctor)$")
    license_number: str | None = None; specialization: str | None = None
class LoginRequest(BaseModel): email: EmailStr; password: str
class Token(BaseModel): access_token: str; token_type: str = "bearer"; role: str
