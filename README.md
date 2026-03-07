# H1B Visa Success Rate Calculator — Lead Generation Tool

A full-stack web application that provides users with an estimated **H1B visa success probability** while capturing qualified leads through a gated results experience.

The tool delivers immediate value through a structured assessment and unlocks detailed insights after users submit their contact information.

---

# Application Flow

1. User completes the **7-factor assessment form** including salary, education, experience, location, and employer characteristics.  
2. User selects **Calculate My Chances**. The backend scoring engine processes the inputs.  
3. A **lead-capture modal** appears displaying a blurred score preview, prompting the user to enter their name and email.  
4. After submission, the **results dashboard** unlocks displaying:
   - Score gauge
   - Estimated success probability
   - Salary competitiveness
   - Key contributing factors
   - Personalized recommendation

---

# Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 with Vite |
| UI Framework | AWS Cloudscape Design System |
| Backend | FastAPI (Python 3.9+) |
| Server | Uvicorn ASGI |
| Database | SQLite using SQLAlchemy (async) with aiosqlite |
| Validation | Pydantic v2 and email-validator |

---

# Project Structure

Lead-generation/
├── backend/
│   ├── main.py
│   ├── calculator.py
│   ├── schemas.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── CalculatorForm.jsx
│   │   │   ├── LeadGateModal.jsx
│   │   │   └── ResultsDashboard.jsx
│   │   └── services/api.js
│   ├── .env
│   └── package.json
│
└── README.md

**Component responsibilities**

- `CalculatorForm.jsx` – Collects user input across seven scoring parameters  
- `LeadGateModal.jsx` – Captures name and email before revealing results  
- `ResultsDashboard.jsx` – Displays the calculated success score and insights  
- `calculator.py` – Implements the scoring algorithm  
- `database.py` – Handles database connection and lead storage  

---

# Setup Instructions

## Quick Start (Recommended)

You can launch the entire stack using the provided automated runner script. This will set up your virtual environments, install all dependencies, start both servers concurrently, and run automated health checks:

```bash
chmod +x start.dev.sh
./start.dev.sh
```

---

## Manual Setup

### Prerequisites

- Python 3.9 or later  
- Node.js 18 or later  
- npm  

---

# Backend Setup

```bash
cd backend

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

uvicorn main:app --reload --port 8000

Backend URL:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs


⸻

Frontend Setup

cd frontend

npm install
npm run dev

Frontend URL:

http://localhost:5173


⸻

Environment Variables

Create frontend/.env:

VITE_API_URL=http://localhost:8000

Update the value if the backend runs on a different host or port.

⸻

API Endpoints

Method	Endpoint	Description
GET	/	Health check
GET	/health	Service health status
POST	/calculate	Runs scoring engine and returns preview result
POST	/submit-lead	Stores lead data and returns full results
GET	/admin/leads	Retrieves all stored leads
GET	/docs	Swagger API documentation


⸻

Example Request — Calculation

Endpoint:

POST /calculate

Request body:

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


⸻

Example Request — Lead Submission

Endpoint:

POST /submit-lead

Request body:

{
  "name": "Alex Johnson",
  "email": "alex@company.com",
  "inputs": {}
}


⸻

Scoring Model

The calculator uses a weighted seven-factor scoring system ranging from 0 to 100.

Factor	Max Points	Notes
Education Level	28	PhD > Master’s > Bachelor’s
Job Role / Specialty	20	STEM roles score highest
Target Location	18	Major tech hubs score highest
Employer Size	14	Larger employers carry higher credibility
Years of Experience	14	Returns diminish after 10 years
Prior H1B Status	6	Indicates familiarity with visa process
Salary Competitiveness	4	Must meet prevailing wage standards

Score Interpretation

Score Range	Category	Meaning
70+	High	Highly competitive petition
45–69	Medium	Moderate probability
Below 45	Low	Consider alternative visa options


⸻

Lead Storage Schema

Leads are stored in the SQLite database backend/leads.db.

Column	Type	Description
id	Integer	Primary key
name	String	Full name
email	String	Lead email address
inputs	JSON	User assessment inputs
result_score	Float	Calculated success probability
result_label	String	High / Medium / Low
created_at	DateTime	Record creation timestamp

All leads can be viewed through:

GET /admin/leads


⸻

Design Decisions

Cloudscape Design System

Selected for:
	•	Production-grade UI components
	•	Built-in accessibility
	•	Consistent enterprise interface patterns

This eliminates the need for extensive custom styling while ensuring a professional interface.

⸻

SQLite Database

SQLite was chosen because:
	•	It requires no infrastructure setup
	•	It is file-based and easy to deploy
	•	It is suitable for development and moderate workloads

Migration to PostgreSQL only requires updating the database connection string.

⸻

Two-Step Calculation Architecture

Two endpoints separate the user journey:

/calculate
	•	Runs the scoring engine before lead capture
	•	Enables a realistic score preview

/submit-lead
	•	Recomputes the score server-side
	•	Prevents client-side result manipulation

⸻

Lead Gate Strategy

The lead gate appears after the user completes the assessment. At this stage, the user has already invested time, making the request for contact details a natural exchange for detailed insights.

⸻

Email Deduplication

If the same email submits multiple assessments:
	•	The existing lead record is updated
	•	Duplicate records are avoided

⸻

Production Build

Frontend build:

cd frontend
npm run build

Backend deployment example:

uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4


⸻

Disclaimer

This tool provides probability estimates for informational purposes only and does not constitute legal advice.
Users should consult a licensed immigration attorney before filing an H1B petition.

