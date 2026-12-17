# Wealth Guard AI - Project Specification

## Project Overview
**Name:** Wealth Guard AI  
**Tagline:** Your Intelligent Financial Guardian  
**Reference:** yaft.in (for UI/UX inspiration)  
**Timeline:** 2-3 months for full-featured application  
**Stack:** React + Python/FastAPI (Web app, desktop + mobile responsive)

---

## Core Features

### 1. Personal Finance Tracking
- **Expense Tracking**: Categorized expenses with tags, recurring expenses
- **Income Tracking**: Multiple income sources, salary, freelance, passive income
- **Budget Management**: Monthly/yearly budgets per category with alerts
- **Transaction Import**: Bank statement parsing (CSV/PDF), API integration ready
- **Financial Reports**: Monthly/quarterly/yearly reports with charts

### 2. Portfolio Management
- **Multi-Asset Support**: Stocks, Mutual Funds, ETFs, Bonds, Crypto, Gold, FDs, Real Estate
- **Real-time Price Updates**: Integration with NSE/BSE, Yahoo Finance, CoinGecko APIs
- **Portfolio Analytics**: XIRR, CAGR, absolute returns, volatility, Sharpe ratio
- **Asset Allocation**: Visual breakdown (pie charts, treemaps)
- **Rebalancing Suggestions**: Target allocation vs current, tax-efficient rebalancing

### 3. AI-Powered Investment Suggestions
- **FD Recommendations**: Best rates across banks, laddering strategy, tax implications
- **SIP Recommendations**: Mutual fund selection based on risk profile, goals, market conditions
- **Stock Suggestions**: Fundamental + technical analysis, sector rotation, momentum
- **Market Condition Analysis**: Macro indicators, sentiment, valuation metrics
- **Goal-Based Planning**: Retirement, education, house, emergency fund calculators

### 4. Net Worth Calculator
- **Assets**:
  - Property (real estate valuation, rental yield)
  - Cash (savings, current accounts, liquid funds)
  - Crypto (wallet integration, exchange API)
  - Investments (stocks, MFs, bonds, gold, FDs)
  - Other assets (vehicles, jewelry, collectibles)
- **Liabilities**:
  - Home loan, personal loan, credit card debt
  - Education loan, vehicle loan
  - Other debts
- **Calculation**: Total Assets - Total Liabilities = Net Worth
- **Tracking**: Historical net worth trend, growth rate

### 5. Cybersecurity & Data Protection
- **End-to-End Encryption**: AES-256 for data at rest, TLS 1.3 for transit
- **Zero-Knowledge Architecture**: Client-side encryption, server never sees plaintext
- **Authentication**: 
  - MFA (TOTP, SMS, Email)
  - Biometric (WebAuthn/Passkeys)
  - Device fingerprinting
- **Authorization**: Role-based access, session management, JWT with rotation
- **Data Protection**:
  - PII encryption at field level
  - Audit logs for all financial actions
  - GDPR/PDPB compliance ready
  - Data export/deletion (right to be forgotten)
- **Security Monitoring**:
  - Anomaly detection (unusual login, large transactions)
  - Rate limiting, DDoS protection
  - Security headers (CSP, HSTS, etc.)
  - Regular penetration testing ready

### 6. AI Chat Assistant
- **Natural Language Queries**: "How much did I spend on food last month?"
- **Investment Advice**: "Should I invest in HDFC Top 100 now?"
- **Portfolio Analysis**: "Analyze my portfolio risk"
- **Tax Optimization**: "How to save tax under 80C?"
- **Goal Planning**: "Plan for retirement at 50"
- **Market Insights**: "What's the market outlook for IT sector?"
- **Multi-language Support**: English, Hindi (expandable)
- **Context Awareness**: Remembers conversation history, user's financial profile

---

## Technical Architecture

### Frontend (React + TypeScript)
```
wealth-guard-client/
├── public/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── common/          # Buttons, inputs, modals, tables
│   │   ├── charts/          # Chart components (Recharts/Chart.js)
│   │   ├── layout/          # Header, sidebar, footer
│   │   └── forms/           # Form components with validation
│   ├── pages/               # Page components
│   │   ├── Dashboard/
│   │   ├── Transactions/
│   │   ├── Portfolio/
│   │   ├── NetWorth/
│   │   ├── Investments/
│   │   ├── Security/
│   │   ├── Chat/
│   │   └── Settings/
│   ├── hooks/               # Custom React hooks
│   ├── context/             # React Context (Auth, Theme, Portfolio)
│   ├── services/            # API services, WebSocket
│   ├── utils/               # Helpers, formatters, validators
│   ├── types/               # TypeScript interfaces
│   ├── styles/              # Global styles, theme
│   └── App.tsx
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

### Backend (FastAPI + Python)
```
wealth-guard-api/
├── app/
│   ├── api/                 # API routes
│   │   ├── v1/
│   │   │   ├── auth.py
│   │   │   ├── transactions.py
│   │   │   ├── portfolio.py
│   │   │   ├── networth.py
│   │   │   ├── investments.py
│   │   │   ├── chat.py
│   │   │   ├── security.py
│   │   │   └── market_data.py
│   │   └── deps.py
│   ├── core/                # Core configuration
│   │   ├── config.py
│   │   ├── security.py      # Encryption, JWT, password hashing
│   │   ├── database.py      # DB connection, session management
│   │   └── exceptions.py
│   ├── models/              # SQLAlchemy models
│   │   ├── user.py
│   │   ├── transaction.py
│   │   ├── portfolio.py
│   │   ├── asset.py
│   │   ├── networth.py
│   │   ├── chat.py
│   │   └── audit_log.py
│   ├── schemas/             # Pydantic schemas
│   │   ├── user.py
│   │   ├── transaction.py
│   │   ├── portfolio.py
│   │   ├── networth.py
│   │   ├── chat.py
│   │   └── investment.py
│   ├── services/            # Business logic
│   │   ├── auth_service.py
│   │   ├── transaction_service.py
│   │   ├── portfolio_service.py
│   │   ├── networth_service.py
│   │   ├── investment_advisor.py
│   │   ├── market_data_service.py
│   │   ├── chat_service.py
│   │   ├── encryption_service.py
│   │   └── notification_service.py
│   ├── tasks/               # Background tasks (Celery)
│   │   ├── portfolio_sync.py
│   │   ├── price_updates.py
│   │   ├── report_generation.py
│   │   └── security_monitoring.py
│   └── utils/               # Helpers
│       ├── validators.py
│       ├── formatters.py
│       └── constants.py
├── tests/
├── alembic/                 # Database migrations
├── requirements.txt
├── pyproject.toml
├── Dockerfile
└── docker-compose.yml
```

### Database Schema (PostgreSQL)
```sql
-- Users & Auth
users (id, email, password_hash, full_name, phone, kyc_status, 
       risk_profile, investment_goals, created_at, updated_at)
user_devices (id, user_id, device_fingerprint, push_token, last_used)
user_sessions (id, user_id, refresh_token_hash, expires_at, ip_address)
mfa_methods (id, user_id, type, secret, is_verified)

-- Finance Core
accounts (id, user_id, name, type, institution, balance, currency, 
          encrypted_credentials, last_synced)
transactions (id, account_id, user_id, amount, currency, type, category,
              subcategory, description, date, tags, is_recurring, 
              recurring_rule, encrypted_notes)
budgets (id, user_id, category, amount, period, start_date, end_date, alert_threshold)

-- Portfolio
portfolios (id, user_id, name, description, is_default)
holdings (id, portfolio_id, asset_id, quantity, avg_buy_price, 
          current_value, purchase_date, platform)
assets (id, symbol, name, type, exchange, currency, sector, 
        current_price, price_updated_at, metadata_json)
asset_prices (id, asset_id, price, volume, timestamp)

-- Net Worth
networth_snapshots (id, user_id, total_assets, total_liabilities, 
                    net_worth, breakdown_json, calculated_at)
properties (id, user_id, name, type, purchase_price, current_value, 
            location, rental_income, loan_outstanding)
crypto_wallets (id, user_id, name, address, blockchain, 
                encrypted_private_key, balance)
debts (id, user_id, name, type, principal, outstanding, interest_rate, 
       emi, lender, start_date, end_date)

-- AI Chat
chat_sessions (id, user_id, title, context_json, created_at, updated_at)
chat_messages (id, session_id, role, content, tokens_used, 
               metadata_json, created_at)

-- Security & Audit
audit_logs (id, user_id, action, resource_type, resource_id, 
            ip_address, user_agent, risk_score, created_at)
security_alerts (id, user_id, type, severity, message, 
                 is_resolved, created_at)
encryption_keys (id, user_id, key_id, encrypted_key, algorithm, 
                 purpose, created_at, rotated_at)

-- Market Data Cache
market_snapshots (id, asset_id, open, high, low, close, volume, date)
sector_performance (id, sector, date, performance_json)
```

---

## API Design (RESTful + WebSocket)

### Authentication
```
POST   /api/v1/auth/register           # Register
POST   /api/v1/auth/login              # Login
POST   /api/v1/auth/refresh            # Refresh access token
POST   /api/v1/auth/logout             # Logout
POST   /api/v1/auth/mfa/setup          # Setup MFA
POST   /api/v1/auth/mfa/verify         # Verify MFA
POST   /api/v1/auth/password/forgot    # Forgot password
POST   /api/v1/auth/password/reset     # Reset password
GET    /api/v1/auth/me                 # Current user
```

### Transactions
```
GET    /api/v1/transactions            # List with filters
POST   /api/v1/transactions            # Create
GET    /api/v1/transactions/{id}       # Get one
PUT    /api/v1/transactions/{id}       # Update
DELETE /api/v1/transactions/{id}       # Delete
POST   /api/v1/transactions/import     # Bulk import
GET    /api/v1/transactions/analytics  # Spending analytics
GET    /api/v1/transactions/export     # Export CSV/PDF
```

### Portfolio
```
GET    /api/v1/portfolios              # List portfolios
POST   /api/v1/portfolios              # Create
GET    /api/v1/portfolios/{id}         # Get with holdings
PUT    /api/v1/portfolios/{id}         # Update
DELETE /api/v1/portfolios/{id}         # Delete
GET    /api/v1/portfolios/{id}/analytics  # Performance metrics
GET    /api/v1/portfolios/{id}/allocation # Asset allocation
POST   /api/v1/portfolios/{id}/rebalance  # Rebalancing suggestions
```

### Net Worth
```
GET    /api/v1/networth                # Current net worth
GET    /api/v1/networth/history        # Historical trend
POST   /api/v1/networth/calculate      # Recalculate
GET    /api/v1/networth/breakdown      # Detailed breakdown
POST   /api/v1/networth/assets/property    # Add property
POST   /api/v1/networth/assets/crypto      # Add crypto wallet
POST   /api/v1/networth/liabilities/debt   # Add debt
```

### Investments (AI Suggestions)
```
GET    /api/v1/investments/fd/recommendations     # FD suggestions
GET    /api/v1/investments/sip/recommendations    # SIP suggestions
GET    /api/v1/investments/stocks/recommendations # Stock suggestions
GET    /api/v1/investments/market/analysis        # Market conditions
GET    /api/v1/investments/goals/plan             # Goal-based planning
POST   /api/v1/investments/goals                  # Create goal
GET    /api/v1/investments/goals                  # List goals
```

### Chat (WebSocket + REST)
```
WS     /api/v1/chat/ws               # WebSocket connection
POST   /api/v1/chat/sessions         # Create session
GET    /api/v1/chat/sessions         # List sessions
GET    /api/v1/chat/sessions/{id}    # Get session with messages
POST   /api/v1/chat/sessions/{id}/messages  # Send message
DELETE /api/v1/chat/sessions/{id}    # Delete session
```

### Security
```
GET    /api/v1/security/status       # Security dashboard
GET    /api/v1/security/audit-logs   # Audit logs
GET    /api/v1/security/alerts       # Security alerts
POST   /api/v1/security/alerts/{id}/resolve  # Resolve alert
GET    /api/v1/security/devices      # Trusted devices
DELETE /api/v1/security/devices/{id} # Revoke device
POST   /api/v1/security/backup       # Encrypted backup
POST   /api/v1/security/restore      # Restore from backup
```

---

## AI/ML Components

### Investment Advisor Service
- **FD Analyzer**: Scrapes bank rates, calculates post-tax returns, suggests laddering
- **SIP Recommender**: MF screener (Sharpe, alpha, expense ratio, AUM, consistency)
- **Stock Analyzer**: Fundamental (PE, PB, ROE, debt/equity) + Technical (RSI, MACD, trends)
- **Market Regime Detector**: Bull/bear/sideways using Nifty/Bank Nifty indicators
- **Risk Profiler**: Questionnaire-based, dynamic adjustment based on behavior

### Chat Service
- **LLM Integration**: OpenAI GPT-4o / Claude 3.5 Sonnet
- **Function Calling**: Access user's financial data via tools
- **RAG Pipeline**: Financial knowledge base (tax laws, investment guides)
- **Context Management**: Sliding window + summary for long conversations
- **Guardrails**: No personalized advice disclaimer, PII filtering

---

## Security Implementation Details

### Encryption Strategy
```
Field-Level Encryption (AES-256-GCM):
- Transaction descriptions, notes
- Account credentials (API keys, passwords)
- Crypto private keys
- PII (phone, address, PAN)

Envelope Encryption:
- Data Encryption Key (DEK) per user
- DEK encrypted with Key Encryption Key (KEK)
- KEK derived from user password + server secret
- Key rotation every 90 days

Client-Side Encryption (Zero-Knowledge):
- Sensitive data encrypted before leaving browser
- Web Crypto API for browser encryption
- Server never sees plaintext
```

### Authentication Flow
```
1. Username/password → Argon2id hash verification
2. MFA challenge (TOTP/WebAuthn)
3. Short-lived JWT access token (15 min)
4. Long-lived refresh token (30 days, rotating)
5. Device fingerprinting for anomaly detection
```

### Security Headers
```
Content-Security-Policy: strict
Strict-Transport-Security: max-age=31536000
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=()
```

---

## Implementation Phases

### Phase 1: Foundation (Weeks 1-3)
- [ ] Project setup (React + FastAPI + PostgreSQL + Docker)
- [ ] Authentication system (JWT, MFA, password reset)
- [ ] Database models & migrations
- [ ] Basic UI layout (dashboard, navigation, theme)
- [ ] CI/CD pipeline

### Phase 2: Core Finance (Weeks 4-6)
- [ ] Transaction CRUD + import/export
- [ ] Category management + budgets
- [ ] Accounts management
- [ ] Basic reports & charts
- [ ] Transaction analytics

### Phase 3: Portfolio Management (Weeks 7-9)
- [ ] Portfolio CRUD
- [ ] Holdings management
- [ ] Real-time price integration (NSE/BSE, Yahoo, CoinGecko)
- [ ] Portfolio analytics (XIRR, allocation, performance)
- [ ] Rebalancing suggestions

### Phase 4: Net Worth Calculator (Weeks 10-11)
- [ ] Property, Cash, Crypto, Debt models
- [ ] Net worth calculation engine
- [ ] Historical tracking & trends
- [ ] Detailed breakdown views

### Phase 5: AI Investment Advisor (Weeks 12-14)
- [ ] FD recommendation engine
- [ ] SIP/MF recommendation engine
- [ ] Stock analysis & suggestions
- [ ] Market condition analysis
- [ ] Goal-based planning calculator

### Phase 6: Cybersecurity Hardening (Weeks 15-16)
- [ ] Field-level encryption implementation
- [ ] Zero-knowledge architecture
- [ ] Audit logging system
- [ ] Anomaly detection
- [ ] Security dashboard
- [ ] Penetration testing preparation

### Phase 7: AI Chat Assistant (Weeks 17-18)
- [ ] WebSocket chat infrastructure
- [ ] LLM integration with function calling
- [ ] Financial knowledge RAG
- [ ] Context management
- [ ] Multi-language support

### Phase 8: Polish & Launch (Weeks 19-20)
- [ ] End-to-end testing
- [ ] Performance optimization
- [ ] Mobile responsiveness
- [ ] Documentation
- [ ] Deployment & monitoring
- [ ] Beta testing & feedback

---

## External Integrations

### Market Data APIs
- **NSE/BSE**: Official APIs or authorized vendors
- **Yahoo Finance**: yfinance library (free)
- **CoinGecko**: Crypto prices (free tier)
- **AMFI**: Mutual fund NAVs
- **RBI**: FD rates, interest rates

### Banking/Payments (Future)
- **Account Aggregator Framework**: Sahamati/RBI approved
- **UPI Autopay**: For SIP mandates
- **Payment Gateway**: Razorpay/Stripe for subscriptions

### Compliance
- **KYC**: Karvy/CVL/KRA integration
- **Tax**: ClearTax/Quicko integration for tax filing

---

## Monitoring & Observability

### Metrics (Prometheus + Grafana)
- API latency, error rates, throughput
- Database query performance
- Cache hit rates
- Background job success/failure
- Business metrics (active users, transactions, portfolio value)

### Logging (ELK Stack / Loki)
- Structured JSON logs
- Correlation IDs for request tracing
- Audit logs separate from application logs
- Security event logging

### Alerting
- PagerDuty/Slack for critical alerts
- Error rate spikes
- Database connectivity issues
- Security anomalies
- Background job failures

---

## Deployment Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Cloudflare │────▶│  Nginx      │────▶│  React App  │
│   (CDN/WAF)  │     │  (Reverse   │     │  (Static)   │
└─────────────┘     │   Proxy)    │     └─────────────┘
                    └──────┬──────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
    ┌──────────┐     ┌──────────┐     ┌──────────┐
    │ FastAPI  │     │ FastAPI  │     │ FastAPI  │
    │ Worker 1 │     │ Worker 2 │     │ Worker N │
    └────┬─────┘     └────┬─────┘     └────┬─────┘
         │                │                │
         └────────────────┼────────────────┘
                          ▼
                   ┌──────────────┐
                   │  PostgreSQL  │
                   │  (Primary)   │
                   └──────┬───────┘
                          │
                   ┌──────┴───────┐
                   │  Redis       │
                   │  (Cache/     │
                   │   Sessions)  │
                   └──────────────┘
```

### Infrastructure (AWS/GCP/Azure)
- **Container Orchestration**: Kubernetes (EKS/GKE/AKS) or Docker Swarm
- **Database**: Managed PostgreSQL (RDS/Cloud SQL)
- **Cache**: Managed Redis (ElastiCache/Memorystore)
- **Storage**: S3/GCS for backups, exports
- **Secrets**: HashiCorp Vault / AWS Secrets Manager
- **CI/CD**: GitHub Actions / GitLab CI

---

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Market data API limits | High | Caching, multiple providers, fallback |
| Regulatory changes | High | Modular compliance layer, legal review |
| Security breach | Critical | Zero-knowledge, encryption, audits |
| LLM costs | Medium | Token optimization, caching, local fallback |
| Data loss | Critical | Automated backups, point-in-time recovery |
| Performance at scale | Medium | Horizontal scaling, read replicas, CDN |

---

## Success Metrics

### Technical
- API p95 latency < 200ms
- 99.9% uptime
- Zero critical security vulnerabilities
- Test coverage > 80%

### Business
- User retention (30-day) > 40%
- Net worth tracking adoption > 60%
- AI chat engagement > 3 sessions/user/week
- Investment suggestion click-through > 15%

---

## Appendix: yaft.in Reference Analysis

Key UI/UX patterns from yaft.in to incorporate:
1. **Clean Dashboard**: Card-based layout with key metrics at top
2. **Transaction List**: Infinite scroll, inline editing, quick filters
3. **Portfolio View**: Visual allocation charts, holding cards with P&L
4. **Goal Tracking**: Progress rings, milestone markers
5. **Mobile-First**: Bottom navigation, swipe actions, compact density
6. **Dark/Light Theme**: System preference detection, manual toggle
7. **Onboarding Flow**: Risk profiling, goal setup, account linking
8. **Notifications**: In-app bell, push for important alerts

---

*Document Version: 1.0*  
*Created: 2026-12-09*  
*Project: Wealth Guard AI*