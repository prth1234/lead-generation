from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, Any, Dict
import re


# ── Request schemas ──────────────────────────────────────────────────────────

class CalculateRequest(BaseModel):
    """Inputs for the H1B success-rate calculator."""
    current_salary: float           # USD
    target_salary: float            # USD
    years_of_experience: int        # 0-40
    education_level: str            # "bachelors" | "masters" | "phd" | "other"
    job_role: str                   # "software_engineer" | "data_scientist" | "manager" | "other"
    location: str                   # "high_demand" | "medium_demand" | "low_demand"
    employer_size: str              # "large" | "medium" | "small" | "startup"
    prior_h1b: bool                 # has held H1B before?
    annual_h1b_volume: int          # 0-10000
    attorney_fee_per_petition: float
    total_employees: int
    h1b_employees: int
    premium_processing: bool

    @field_validator("annual_h1b_volume", "total_employees", "h1b_employees", "attorney_fee_per_petition")
    @classmethod
    def validate_positive(cls, v):
        if v < 0:
            raise ValueError("Numeric fields must be non-negative")
        return v

    @field_validator("years_of_experience")
    @classmethod
    def validate_experience(cls, v):
        if not (0 <= v <= 40):
            raise ValueError("Years of experience must be between 0 and 40")
        return v

    @field_validator("current_salary", "target_salary")
    @classmethod
    def validate_salary(cls, v):
        if v < 0 or v > 10_000_000:
            raise ValueError("Salary must be a positive number")
        return v

    @field_validator("education_level")
    @classmethod
    def validate_education(cls, v):
        allowed = {"bachelors", "masters", "phd", "other"}
        if v not in allowed:
            raise ValueError(f"education_level must be one of {allowed}")
        return v

    @field_validator("job_role")
    @classmethod
    def validate_role(cls, v):
        allowed = {"software_engineer", "data_scientist", "manager", "other"}
        if v not in allowed:
            raise ValueError(f"job_role must be one of {allowed}")
        return v

    @field_validator("location")
    @classmethod
    def validate_location(cls, v):
        allowed = {"high_demand", "medium_demand", "low_demand"}
        if v not in allowed:
            raise ValueError(f"location must be one of {allowed}")
        return v

    @field_validator("employer_size")
    @classmethod
    def validate_employer(cls, v):
        allowed = {"large", "medium", "small", "startup"}
        if v not in allowed:
            raise ValueError(f"employer_size must be one of {allowed}")
        return v


class LeadCaptureRequest(BaseModel):
    """Lead info + the original inputs (sent once user unlocks results)."""
    name: str
    email: EmailStr
    company_name: str
    phone: str
    inputs: Dict[str, Any]         # mirrors CalculateRequest fields

    @field_validator("name", "company_name")
    @classmethod
    def validate_name(cls, v):
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Name must be at least 2 characters")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        v = v.strip()
        if len(v) < 5:
            raise ValueError("Provide a valid phone number")
        return v


# ── Response schemas ─────────────────────────────────────────────────────────

class CalculationResult(BaseModel):
    success_rate: float             # 0-100
    label: str                      # e.g. "High", "Medium", "Low"
    suggested_salary_min: int       # USD
    suggested_salary_max: int       # USD
    key_factors: list[str]          # human-readable factor notes
    recommendation: str             # one-paragraph recommendation
    estimated_current_cost: int
    estimated_platform_savings: int


class LeadResponse(BaseModel):
    id: int
    message: str
    result: CalculationResult
