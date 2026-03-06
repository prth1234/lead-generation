"""
FastAPI Application — H1B Lead Generation Calculator
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import ValidationError
import logging

from database import init_db, get_db, Lead
from schemas import CalculateRequest, LeadCaptureRequest, CalculationResult, LeadResponse
from calculator import calculate_h1b

# ── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── App setup ────────────────────────────────────────────────────────────────
app = FastAPI(
    title="H1B Success Calculator API",
    description="Lead generation calculator — computes H1B success probability and captures leads.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await init_db()
    logger.info("Database initialised.")


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "message": "H1B Calculator API is running"}


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy"}


@app.post("/calculate", response_model=CalculationResult, tags=["Calculator"])
async def calculate(req: CalculateRequest):
    """
    Step 1 — Run the calculation without capturing a lead.
    Returns a *preview* result (success rate is intentionally blurred/hidden on the frontend
    until the user submits their lead info via /submit-lead).
    """
    try:
        result = calculate_h1b(req)
        return result
    except Exception as e:
        logger.error(f"Calculation error: {e}")
        raise HTTPException(status_code=500, detail="Calculation failed. Please try again.")


@app.post("/submit-lead", response_model=LeadResponse, tags=["Leads"])
async def submit_lead(req: LeadCaptureRequest, db: AsyncSession = Depends(get_db)):
    """
    Step 2 — Capture the lead then return the full result.
    The frontend calls this endpoint only after the user enters name + email.
    """
    try:
        # Validate + rebuild CalculateRequest from nested inputs dict
        # This ensures bad enum/field values in inputs are rejected with 422
        try:
            calc_req = CalculateRequest(**req.inputs)
        except (ValidationError, TypeError) as ve:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid inputs: {ve}",
            )

        result = calculate_h1b(calc_req)

        # Check for duplicate email — upsert instead of duplicate
        existing = await db.execute(select(Lead).where(Lead.email == str(req.email)))
        existing_lead = existing.scalar_one_or_none()

        if existing_lead:
            existing_lead.name = req.name
            existing_lead.company_name = req.company_name
            existing_lead.phone = req.phone
            existing_lead.inputs = req.inputs
            existing_lead.result_score = result.success_rate
            existing_lead.result_label = result.label
            await db.commit()
            await db.refresh(existing_lead)
            lead_id = existing_lead.id
        else:
            new_lead = Lead(
                name=req.name,
                email=str(req.email),
                company_name=req.company_name,
                phone=req.phone,
                inputs=req.inputs,
                result_score=result.success_rate,
                result_label=result.label,
            )
            db.add(new_lead)
            await db.commit()
            await db.refresh(new_lead)
            lead_id = new_lead.id

        logger.info(f"Lead captured: {req.email} (id={lead_id})")

        return LeadResponse(
            id=lead_id,
            message="Thank you! Your personalised report is ready.",
            result=result,
        )

    except HTTPException:
        raise  # let FastAPI handle it cleanly
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"Lead submission error: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.get("/admin/leads", tags=["Admin"])
async def get_leads(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    """Admin endpoint — list all captured leads."""
    result = await db.execute(select(Lead).offset(skip).limit(limit).order_by(Lead.created_at.desc()))
    leads = result.scalars().all()
    total = await db.execute(select(func.count(Lead.id)))
    return {
        "total": total.scalar(),
        "leads": [
            {
                "id": l.id,
                "name": l.name,
                "email": l.email,
                "company_name": l.company_name,
                "phone": l.phone,
                "inputs": l.inputs,
                "result_score": l.result_score,
                "result_label": l.result_label,
                "created_at": l.created_at.isoformat() if l.created_at else None,
            }
            for l in leads
        ],
    }
