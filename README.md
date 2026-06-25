<div align="center">

# 🏨 Orwion CRM

### Multi-Tenant Hotel & IT Consulting Management Platform

A full-stack, enterprise-grade CRM application managing hotel guest operations, IT consulting services, and WhatsApp-powered communication — all under one roof.

[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev/)

</div>

---

## 📋 Overview

**Orwion CRM** is a production-grade, multi-tenant platform built for [Orwion Teknoloji](https://orwion.com). It unifies two distinct business verticals into a single application:

- **🏨 Hotel CRM** — Guest request management, WhatsApp automation, bar stock tracking, restaurant reservations, surveys, and guest reviews
- **🖥️ IT Consulting** — Ticket lifecycle management, asset tracking, service forms, proposal generation with PDF export, and KVKK (GDPR-equivalent) inventory compliance

The project was successfully **migrated from a Python/MongoDB monolith** to a modern **NestJS/PostgreSQL/Vite** architecture with full Prisma ORM integration, role-based access control, real-time WebSocket notifications, and Swagger API documentation.

---

## ✨ Key Features

### Hotel Operations
| Feature | Description |
|---------|-------------|
| **Guest Request Management** | Department-based ticket routing with AI-powered language detection & translation (Gemini) |
| **WhatsApp Integration** | Automated messaging via Twilio API — welcome messages, reservation confirmations, workflow automation |
| **WhatsApp Conversations** | Real-time bi-directional chat with guests, AI auto-reply support |
| **Bar Stock Tracking** | Daily inventory counts, consumption analytics, multi-currency cost tracking (TL/EUR) |
| **Restaurant Reservations** | Multi-restaurant reservation management with WhatsApp notifications |
| **Guest Reviews** | Google Places API integration for automatic review aggregation |
| **Surveys** | Customizable guest satisfaction surveys with analytics |
| **Guest Portal** | Public-facing portal for guests to submit requests, view reservations, and complete surveys |

### IT Consulting
| Feature | Description |
|---------|-------------|
| **Ticket System** | Full lifecycle: `pending → assigned → in_progress → completed` with priority management |
| **Asset Management** | Equipment tracking with warranty expiration alerts and barcode support |
| **Service Forms** | Digital service reports with customer signature capture |
| **Proposals** | Line-item quotations with KDV (VAT) calculations, PDF generation via pdfmake |
| **KVKK Inventory** | Regulatory compliance tracking for IT equipment (devices, IP/MAC addresses, etc.) |

### Platform-Wide
| Feature | Description |
|---------|-------------|
| **Multi-Tenancy** | Company-based data isolation — each hotel/client sees only their own data |
| **RBAC** | Role-based access control (`admin`, `manager`, `staff`, `customer`) with module-level permissions |
| **Audit Logging** | Full change history with Prisma middleware — tracks CREATE/UPDATE/DELETE with old/new data diffs |
| **Real-Time Notifications** | WebSocket-powered push notifications via Socket.IO |
| **Dynamic Departments** | Configurable department structure per company |
| **Setup Wizard** | Guided onboarding flow for new companies |
| **Reports & Analytics** | Dashboard with Recharts — tickets, revenue, guest request trends, department performance |
| **Demo Mode** | Time-limited demo accounts for prospective clients |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    FRONTEND  (Vite + React 19)                      │
│                                                                     │
│   Auth ─── IT Consulting ─── Hotel CRM ─── Guest Portal            │
│    │            │                 │              │                   │
│    └────────────┴─────────────────┴──────────────┘                  │
│              Axios Client (camelCase) + React Query                 │
│              AuthContext + Socket.IO Client                         │
└──────────────────────────┬──────────────────────────────────────────┘
                           │  REST API (JSON) + WebSocket
                           ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    BACKEND  (NestJS 11 + TypeScript)                  │
│                                                                      │
│   ┌──────────┐  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  │
│   │Auth/JWT  │  │IT Consulting │  │  Hotel CRM   │  │Integration│  │
│   │Guard     │  │ Tickets      │  │ GuestRequest │  │ Twilio    │  │
│   │Roles     │  │ Assets       │  │ Reservations │  │ Gemini AI │  │
│   │Throttle  │  │ Proposals    │  │ BarStock     │  │ Google    │  │
│   │Helmet    │  │ ServiceForms │  │ Reviews      │  │ Places    │  │
│   │          │  │ Inventory    │  │ Surveys      │  │ Sentry    │  │
│   └──────────┘  └──────────────┘  └──────────────┘  └───────────┘  │
│                                                                      │
│   Prisma ORM ─── Bull Queue (Redis) ─── Audit Middleware            │
└──────────────────────────┬───────────────────────────────────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
   ┌──────────────────┐     ┌──────────────────┐
   │  PostgreSQL 15   │     │    Redis 7       │
   │  (Primary DB)    │     │  (Job Queues)    │
   └──────────────────┘     └──────────────────┘
```

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **NestJS 11** | Modular, TypeScript-first Node.js framework |
| **PostgreSQL 15** | Relational database with full ACID compliance |
| **Prisma 6** | Type-safe ORM with migrations & seeding |
| **Passport + JWT** | Stateless authentication with role-based guards |
| **Swagger (OpenAPI)** | Auto-generated API documentation at `/docs` |
| **Bull + Redis** | Background job processing (WhatsApp queues, scheduled tasks) |
| **Socket.IO** | Real-time WebSocket notifications |
| **Twilio** | WhatsApp Business API integration |
| **Google Generative AI** | Guest message translation & AI-powered replies |
| **Helmet + Throttler** | Security headers & rate limiting |
| **Sentry** | Error monitoring & performance tracing |
| **ExcelJS + pdfmake** | Excel/PDF report generation |

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 19** | UI framework with latest features |
| **Vite 7** | Lightning-fast build tool & dev server |
| **TailwindCSS 3** | Utility-first styling with custom design tokens |
| **shadcn/ui (Radix)** | 40+ accessible, headless UI components |
| **React Router 7** | Client-side routing with protected routes |
| **React Query** | Server state management & caching |
| **React Hook Form + Zod** | Type-safe form validation |
| **Recharts** | Data visualization & dashboard charts |
| **Socket.IO Client** | Real-time notification handling |
| **Lucide React** | Modern icon library |
| **Playwright** | End-to-end testing framework |

### Infrastructure
| Technology | Purpose |
|------------|---------|
| **Docker Compose** | Container orchestration (PostgreSQL + Redis + Backend) |
| **GitHub Actions** | CI/CD pipeline with E2E testing |
| **PWA (Vite Plugin)** | Progressive Web App support for mobile |

---

## 📁 Project Structure

```
orwion-crm/
├── backend/
│   ├── src/
│   │   ├── auth/              # JWT authentication & role guards
│   │   ├── crm/               # Hotel CRM module (stats, dashboard)
│   │   ├── guest-request/     # Guest request CRUD & AI translation
│   │   ├── integrations/      # Twilio WhatsApp & Gemini AI
│   │   ├── ticket/            # IT support ticket management
│   │   ├── company/           # Multi-tenant company management
│   │   ├── asset/             # IT equipment tracking
│   │   ├── proposal/          # Quotation & PDF generation
│   │   ├── service-form/      # Digital service reports
│   │   ├── bar-stock/         # Bar inventory & cost analytics
│   │   ├── reservations/      # Restaurant reservation system
│   │   ├── reviews/           # Guest review aggregation
│   │   ├── surveys/           # Guest satisfaction surveys
│   │   ├── notification/      # WebSocket push notifications
│   │   ├── audit-log/         # Change history middleware
│   │   ├── reports/           # Analytics & report generation
│   │   ├── departments/       # Dynamic department configuration
│   │   ├── dashboard/         # Aggregated statistics
│   │   ├── prisma/            # Database client & audit middleware
│   │   └── common/            # Filters, interceptors, utilities
│   ├── prisma/
│   │   └── schema.prisma      # 25+ models, full relational schema
│   └── test/                  # E2E tests (Jest + Supertest)
│
├── frontend/
│   ├── src/
│   │   ├── pages/             # 36 page components
│   │   ├── components/ui/     # shadcn/ui component library
│   │   ├── context/           # Auth & theme context providers
│   │   ├── hooks/             # Custom React hooks
│   │   └── lib/               # API client, utilities
│   └── e2e/                   # Playwright E2E test suites
│
├── docker-compose.yml         # PostgreSQL + Redis + Backend
├── .github/workflows/         # CI/CD pipeline
└── projectrules.md            # Development guidelines
```

---

## 🗄️ Database Schema

The PostgreSQL database uses **25+ Prisma models** with full relational integrity:

```
User ──────────┬──── Company ────┬──── Guest
  │            │       │         │      │
  │       Ticket ──── Asset     Bar ── BarStock
  │            │                 │
  │       ServiceForm     GuestRequest
  │            │                 │
  │       Proposal        GuestReservation
  │            │
  │       Notification    Reservation
  │                            │
  │                       Review
  │
AuditLog                 Survey ─── SurveyQuestion ─── SurveyOption
                                        │
                                   SurveyResponse

WhatsappTemplate ─── WhatsappTemplateTranslation ─── Language
       │
  WhatsappRule

WhatsappConversation ─── WhatsappMessage

WhatsappWorkflow ─── WhatsappWorkflowStep

Department
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 22.12
- **PostgreSQL** 15+
- **Redis** 7+
- **Yarn** 1.22+

### Quick Start with Docker

```bash
# Clone the repository
git clone https://github.com/orwionteknoloji/CRM.git
cd CRM

# Start PostgreSQL & Redis
docker-compose up -d

# Setup backend
cd backend
cp .env.example .env          # Configure your environment variables
yarn install
npx prisma generate
npx prisma migrate dev
yarn start:dev                 # Runs on http://localhost:3001

# Setup frontend (new terminal)
cd frontend
yarn install
yarn start                     # Runs on http://localhost:5173
```

### Environment Variables

<details>
<summary>Backend (.env)</summary>

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5433/orwion_crm

# Authentication
JWT_SECRET=your-secret-key

# WhatsApp (Twilio)
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_NUMBER=whatsapp:+1...

# AI Translation (Google Gemini)
GEMINI_API_KEY=...

# Google Reviews
GOOGLE_PLACES_API_KEY=...
GOOGLE_PLACE_ID=...

# Monitoring
SENTRY_DSN=...

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
```

</details>

<details>
<summary>Frontend (.env)</summary>

```env
VITE_BACKEND_URL=http://localhost:3001
```

</details>

---

## 🧪 Testing

```bash
# Backend E2E tests
cd backend
yarn test:e2e

# Frontend E2E tests (Playwright)
cd frontend
npx playwright install --with-deps chromium
yarn test:e2e
```

---

## 📖 API Documentation

When the backend is running, visit **http://localhost:3001/docs** for the interactive Swagger UI with:
- Complete endpoint documentation
- DTO schemas & validation rules
- Try-it-out functionality for all endpoints

---

## 🔐 Security

- **JWT Authentication** with configurable expiration
- **Role-Based Access Control** (RBAC) enforced at every endpoint
- **Helmet** security headers
- **Rate Limiting** via `@nestjs/throttler`
- **Prisma parameterized queries** — SQL injection prevention
- **CORS** whitelist configuration
- **bcrypt** password hashing (cost factor 10)
- **Multi-tenant data isolation** — company-scoped queries

---

## 📄 License

> **⚠️ All Rights Reserved**
>
> This project is proprietary software developed by **Ali Darı** for **[Orwion Teknoloji](https://orwion.com)**.
>
> Unauthorized use, copying, modification, distribution, or any form of reproduction of this software — in whole or in part — is **strictly prohibited** without prior written permission from both the developer and Orwion Teknoloji.
>
> This repository is made public **for portfolio/demonstration purposes only**. Viewing the source code does not grant any license to use, modify, or redistribute it.

---

> **⚠️ Tüm Hakları Saklıdır**
>
> Bu proje **Ali Darı** tarafından **[Orwion Teknoloji](https://orwion.com)** için geliştirilmiş tescilli bir yazılımdır.
>
> Bu yazılımın tamamının veya herhangi bir parçasının izinsiz kullanılması, kopyalanması, değiştirilmesi, dağıtılması veya herhangi bir biçimde çoğaltılması, hem geliştiricinin hem de Orwion Teknoloji'nin yazılı izni olmaksızın **kesinlikle yasaktır**.
>
> Bu depo yalnızca **portfolyo/tanıtım amaçlı** herkese açıktır. Kaynak kodun görüntülenmesi, kullanım, değiştirme veya yeniden dağıtım hakkı vermez.
