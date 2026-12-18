# WealthGuard AI

**Private Wealth Intelligence & Portfolio Management OS** — built for Indian & global investors with live Demat broker sync, multi-account cashflow tracking, net-worth analytics, and an AI financial analyst.

---

## Key Features

- **Financial Overview & Analytics**
  - Interactive **Cash Flow & Allocation Sankey** diagram, monthly income vs. expense comparisons, and category breakdown charts (`Recharts`).
  - Date-range presets (`All Time`, `This Month`, `30D`, `90D`), 3D spatial `TiltCard` KPIs, and skeleton loading states.
- **Connected Accounts Hub & Auto-Sync (`/accounts`)**
  - **Indian Demat Live Sync:** Connect **Angel One SmartAPI** (API Key + Client ID + MPIN + TOTP), **Dhan**, or **Upstox** to pull live Demat holdings directly into your portfolio.
  - **Salary & Savings Accounts:** Auto-import bank statement CSVs or SMS/email alerts with automatic income/expense categorization, plus 1-click recurring salary posting.
  - **Crypto On-Chain Sync:** Fetch live balances and INR valuations for **Bitcoin**, **Ethereum**, **Polygon**, and **Solana** public wallet addresses.
- **Portfolio, Net Worth & Investments**
  - Track equities, mutual funds, ETFs, real estate, crypto wallets, and liabilities/debts in one consolidated balance sheet.
  - Curated **FD**, **SIP**, and **Stock** ideas alongside long-term investment goal planning.
- **AI Financial Analyst (`/chat`)**
  - Powered by **Groq** / **Gemini** with **Broker Screenshot AI Importer** (upload an Angel One / broker holdings screenshot to parse and import stocks automatically).
- **Security, Auth & User Profile**
  - JWT authentication with **Google & GitHub OAuth**, **2FA / TOTP MFA**, trusted device management, and AES-256-GCM security posture monitoring.
  - **User Profile & Settings (`/settings`):** Custom profile photo upload, editable risk profile, base currency, annual income, Dark/Light/System theme switching, CSV data export, and hold-to-confirm destructive actions.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`wealth-guard-client`)** | React 18, TypeScript, Vite, Tailwind CSS, TanStack React Query, React Router, Recharts, Lucide Icons, Geist & Geist Mono |
| **Backend (`wealth-guard-api`)** | Python, FastAPI, SQLAlchemy 2 (Async), Pydantic v2, PostgreSQL / SQLite, HTTPX, yFinance |
| **Auth & Security** | JWT (Access + Refresh), OAuth 2.0 (Google & GitHub), TOTP MFA (`pyotp`), Argon2/Bcrypt |
| **Deployment** | Vercel (Frontend) + Render Blueprint (`render.yaml` for Backend) |

---

## Project Structure

```text
.
├── wealth-guard-client/     # React + Vite + TypeScript frontend
│   ├── public/images/       # Static assets
│   └── src/
│       ├── components/      # Common UI (TiltCard, AmbientBackground, Skeletons, etc.) & Layouts
│       ├── context/         # AuthContext & ThemeContext
│       ├── pages/           # Dashboard, Accounts, Transactions, Portfolio, NetWorth, Investments, Chat, Security, Settings
│       └── services/        # Axios API client
├── wealth-guard-api/        # FastAPI async backend
│   └── app/
│       ├── api/v1/          # auth, accounts, transactions, portfolio, networth, investments, chat, security, market_data
│       ├── core/            # config, database, security, exceptions
│       ├── models/          # SQLAlchemy async models
│       ├── schemas/         # Pydantic request/response schemas
│       └── services/        # AI, market data, and portfolio services
├── docker-compose.yml
└── render.yaml
```

---

## Local Development

### 1. Backend (`wealth-guard-api`)

```bash
cd wealth-guard-api
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (`wealth-guard-client`)

```bash
cd wealth-guard-client
npm install
npm run dev
```

Create `wealth-guard-client/.env` (if connecting to a custom backend URL):

```env
VITE_API_URL=http://localhost:8000
```

---

## Environment Variables (Backend)

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL (`postgresql+asyncpg://...`) or SQLite (`sqlite+aiosqlite:///./wealthguard.db`) |
| `JWT_SECRET_KEY` | Secret key for signing JWT tokens |
| `GROQ_API_KEY` | API key for Groq AI Analyst responses |
| `GEMINI_API_KEY` | Optional Google Gemini API key |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 credentials |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth 2.0 credentials |
| `FRONTEND_URL` | Deployed frontend URL (used for OAuth redirects & CORS) |

---

## Production Build

```bash
cd wealth-guard-client
npm run build
```
