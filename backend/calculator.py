"""
H1B Success Rate Calculation Engine
====================================
Pure-Python logic; no external dependencies.
All scores accumulate on a 0-100 scale.
"""

from schemas import CalculateRequest, CalculationResult


# ── Weight tables ────────────────────────────────────────────────────────────

EDUCATION_SCORE = {
    "phd":        28,
    "masters":    22,
    "bachelors":  14,
    "other":       5,
}

ROLE_SCORE = {
    "software_engineer": 20,
    "data_scientist":    18,
    "manager":           12,
    "other":              8,
}

LOCATION_SCORE = {
    "high_demand":   18,
    "medium_demand": 12,
    "low_demand":     6,
}

EMPLOYER_SCORE = {
    "large":   14,
    "medium":  10,
    "small":    6,
    "startup":  4,
}

# Experience score: capped, diminishing returns
def _experience_score(years: int) -> float:
    if years <= 0:
        return 0
    if years <= 2:
        return years * 2.0
    if years <= 5:
        return 4 + (years - 2) * 1.5
    if years <= 10:
        return 8.5 + (years - 5) * 0.8
    return min(14, 12.5 + (years - 10) * 0.15)


# Prior H1B bonus
PRIOR_H1B_SCORE = 6

# Salary competitiveness (target vs current, capped)
def _salary_score(current: float, target: float) -> float:
    if current <= 0:
        return 0
    ratio = target / current
    if ratio < 0.8:
        return 0      # taking a pay cut – suspect
    if ratio <= 1.2:
        return 4      # competitive
    if ratio <= 1.5:
        return 2      # aggressive but possible
    return 0          # unrealistic


# ── Main function ────────────────────────────────────────────────────────────

def calculate_h1b(req: CalculateRequest) -> CalculationResult:
    edu    = EDUCATION_SCORE[req.education_level]
    role   = ROLE_SCORE[req.job_role]
    loc    = LOCATION_SCORE[req.location]
    emp    = EMPLOYER_SCORE[req.employer_size]
    exp    = _experience_score(req.years_of_experience)
    prior  = PRIOR_H1B_SCORE if req.prior_h1b else 0
    sal    = _salary_score(req.current_salary, req.target_salary)

    raw_score = edu + role + loc + emp + exp + prior + sal
    # max possible raw ≈ 28+20+18+14+14+6+4 = 104  →  cap at 100
    success_rate = round(min(raw_score, 100), 1)

    # Label
    if success_rate >= 70:
        label = "High"
    elif success_rate >= 45:
        label = "Medium"
    else:
        label = "Low"

    # Suggested salary range — blend of current + role-based benchmarks
    role_base = {
        "software_engineer": 120_000,
        "data_scientist":    115_000,
        "manager":           130_000,
        "other":             90_000,
    }[req.job_role]

    location_multiplier = {
        "high_demand":   1.25,
        "medium_demand": 1.05,
        "low_demand":    0.90,
    }[req.location]

    base_salary = max(req.target_salary, role_base) * location_multiplier
    suggested_min = int(round(base_salary * 0.95 / 1000) * 1000)
    suggested_max = int(round(base_salary * 1.15 / 1000) * 1000)

    # Key factors (human-readable bullets)
    factors = []
    if edu >= 22:
        factors.append("Advanced degree significantly strengthens your petition")
    elif edu <= 5:
        factors.append("Higher education credentials would improve your profile")

    if exp >= 10:
        factors.append(f"{req.years_of_experience} years of experience is a strong asset")
    elif req.years_of_experience < 2:
        factors.append("Limited experience may require stronger employer sponsorship support")

    if req.location == "high_demand":
        factors.append("High-demand metro area improves lottery selection odds")
    elif req.location == "low_demand":
        factors.append("Consider roles in high-demand regions for better success rates")

    if req.employer_size in ("large", "medium"):
        factors.append("Established employer sponsorship improves petition credibility")
    else:
        factors.append("Smaller employer may require additional documentation for USCIS")

    if req.prior_h1b:
        factors.append("Prior H1B status (cap-exempt transfers are faster)")

    if not factors:
        factors.append("Profile is balanced — focus on strong documentation")

    # Recommendation
    if success_rate >= 70:
        rec = (
            "Your profile is highly competitive for an H1B petition. Focus on preparing "
            "a thorough LCA filing and ensure your employer's legal team has complete "
            "documentation. Consider cap-exempt options if available."
        )
    elif success_rate >= 45:
        rec = (
            "Your profile has a reasonable chance in the H1B lottery. Strengthen your "
            "application with detailed specialty occupation letters, strong employer "
            "support letters, and ensure your salary meets prevailing wage requirements."
        )
    else:
        rec = (
            "Your current profile may face challenges. Consider pursuing an advanced "
            "degree, gaining more specialized experience, or exploring alternative visa "
            "paths (O-1, EB-2 NIW, or L-1) before applying for H1B."
        )

    # Cost calculation logic
    base_uscis_fee = 460
    acw_fee = 500
    fraud_fee = 500
    premium_fee = 2805 if req.premium_processing else 0
    safe_total = max(req.total_employees, 1)
    public_law_fee = 4000 if (req.total_employees > 50 and (req.h1b_employees / safe_total) >= 0.5) else 0

    total_uscis_fee = base_uscis_fee + acw_fee + fraud_fee + premium_fee + public_law_fee
    per_petition_current_cost = total_uscis_fee + req.attorney_fee_per_petition
    estimated_current_cost = int(per_petition_current_cost * req.annual_h1b_volume)
    
    platform_attorney_fee = 600
    savings_per_petition = max(0, req.attorney_fee_per_petition - platform_attorney_fee)
    estimated_platform_savings = int(savings_per_petition * req.annual_h1b_volume)

    return CalculationResult(
        success_rate=success_rate,
        label=label,
        suggested_salary_min=suggested_min,
        suggested_salary_max=suggested_max,
        key_factors=factors,
        recommendation=rec,
        estimated_current_cost=estimated_current_cost,
        estimated_platform_savings=estimated_platform_savings,
    )
