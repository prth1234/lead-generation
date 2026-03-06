# H1B Visa Success Rate Calculator — Lead Generation Tool

A full-stack web application that delivers instant value to users by calculating their H1B visa success probability, while capturing leads via a gated result experience.

## 🖥️ Live Demo Flow

1. User fills out the **7-factor assessment form** (salary, education, experience, location, etc.)
2. Clicks **"Calculate My Chances"** — backend runs the scoring engine
3. A **lead-gate modal** appears showing a *blurred* score teaser — user enters name & email
4. Full **results dashboard** unlocks: score gauge, salary range, key factors, personalised recommendation

---

## 🏗️ Tech Stack

| Layer     | Technology                                         |
|-----------|----------------------------------------------------|
| Frontend  | React 18 + Vite, **AWS Cloudscape Design System**  |
| Backend   | **FastAPI** (Python 3.9+), Uvicorn ASGI server     |
| Database  | SQLite via SQLAlchemy (async) + aiosqlite           |
| Validation| Pydantic v2, email-validator                       |

---

## 📁 Project Structure

```
Lead-generation/
├── backend/
│   ├── main.py          # FastAPI app, routes
│   ├── calculator.py    # H1B scoring engine (pure Python)
│   ├── schemas.py       # Pydantic request/response models
│   ├── database.py      # SQLAlchemy async setup + Lead model
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                    # Main orchestrator (form → gate → results)
│   │   ├── components/
│   │   │   ├── CalculatorForm.jsx     # 7-factor input form
│   │   │   ├── LeadGateModal.jsx      # Blurred score + lead capture
│   │   │   └── ResultsDashboard.jsx   # Score gauge, salary card, factors
│   │   └── services/api.js            # Axios API client
│   ├── .env                           # VITE_API_URL
│   └── package.json
│
└── README.md
```

---

## 🚀 Setup Instructions

### Prerequisites

- **Python 3.9+**
- **Node.js 18+** and npm

---

### Backend

```bash
cd backend

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server (auto-reloads on code changes)
uvicorn main:app --reload --port 8000
```

Backend will be available at: **http://localhost:8000**
Interactive API docs: **http://localhost:8000/docs**

---

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Frontend will be available at: **http://localhost:5173**

---

### Environment Variables

`frontend/.env`:
```
VITE_API_URL=http://localhost:8000
```
Change this if your backend runs on a different host/port.

---

## 🔌 API Endpoints

| Method | Endpoint        | Description                                      |
|--------|-----------------|--------------------------------------------------|
| GET    | `/`             | Health check                                     |
| GET    | `/health`       | Health status                                    |
| POST   | `/calculate`    | Run scorer — returns preview result              |
| POST   | `/submit-lead`  | Capture lead + return full result                |
| GET    | `/admin/leads`  | List all captured leads (admin only)             |
| GET    | `/docs`         | Swagger interactive API documentation            |

### POST `/calculate` — Request body

```json
{
  "current_salary": 95000,
  "target_salary": 120000,
  "years_of_experience": 5,
  "education_level": "masters",
  "job_role": "software_engineer",
  "location": "high_demand",
  "employer_size": "large",
  "prior_h1b": false
}
```

### POST `/submit-lead` — Request body

```json
{
  "name": "Alex Johnson",
  "email": "alex@company.com",
  "inputs": { /* same as above */ }
}
```

---

## 🧮 Scoring Model

The calculator uses a **weighted 7-factor model** (0–100 scale):

| Factor                  | Max Points | Notes                              |
|-------------------------|------------|------------------------------------|
| Education Level         | 28         | Ph.D. > Master's > Bachelor's      |
| Job Role / Specialty    | 20         | STEM roles score highest           |
| Target Location         | 18         | SF/NYC/Seattle = max               |
| Employer Size           | 14         | Large corps = better credibility   |
| Years of Experience     | 14         | Diminishing returns after 10 yrs   |
| Prior H1B Status        | 6          | Bonus — cap-exempt possible        |
| Salary Competitiveness  | 4          | Target must meet prevailing wage   |

**Score thresholds:**
- 🟢 **High** (≥70): Highly competitive petition
- 🟡 **Medium** (45–69): Reasonable probability
- 🔴 **Low** (<45): Consider other visa paths

---

## 💾 Lead Storage

Leads are stored in **SQLite** (`backend/leads.db`) with the following schema:

| Column         | Type    | Description                        |
|----------------|---------|------------------------------------|
| id             | Integer | Auto-increment primary key         |
| name           | String  | Lead's full name                   |
| email          | String  | Work email (indexed, de-duped)     |
| inputs         | JSON    | All form inputs                    |
| result_score   | Float   | Calculated success rate            |
| result_label   | String  | "High" / "Medium" / "Low"         |
| created_at     | DateTime| UTC timestamp                      |

View all captured leads:
```
GET http://localhost:8000/admin/leads
```

---

## 🎨 Design Decisions & Assumptions

### Why Cloudscape Design System?
Cloudscape is AWS's production-grade design system — battle-tested for data-heavy, enterprise applications. It provides accessible, responsive components out of the box without CSS customisation overhead.

### Why SQLite?
SQLite requires zero infrastructure setup, is file-based (zero configuration), and is perfect for development and small-to-medium production loads. Migrating to PostgreSQL requires only changing `DATABASE_URL` in `database.py`.

### Two-step API design
- `/calculate` runs the scorer first (before lead capture) so the blurred teaser score is *real*
- `/submit-lead` re-runs the scorer server-side to prevent result spoofing from the client

### Lead gate UX
The blurred score intentionally creates curiosity without feeling forced — the user has *already invested* time in the form, making the name/email trade-off feel fair.

### Email de-duplication
If the same email submits again with different inputs, the existing lead record is updated rather than duplicated.

---

## 📦 Building for Production

```bash
# Frontend
cd frontend && npm run build   # outputs to frontend/dist/

# Backend
# Deploy with: uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

---

## ⚠️ Disclaimer

This tool provides **estimates only** and does not constitute legal advice. Always consult a licensed immigration attorney before filing an H1B petition.
