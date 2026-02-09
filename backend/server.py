from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage
from twilio.rest import Client as TwilioClient
from twilio.base.exceptions import TwilioRestException

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Orwion Teknoloji Portal API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

SECRET_KEY = os.environ.get('JWT_SECRET', 'orwion-super-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# Twilio Configuration (Sandbox - test için)
TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID', '')
TWILIO_AUTH_TOKEN = os.environ.get('TWILIO_AUTH_TOKEN', '')
TWILIO_WHATSAPP_NUMBER = os.environ.get('TWILIO_WHATSAPP_NUMBER', 'whatsapp:+14155238886')
HOTEL_NAME = os.environ.get('HOTEL_NAME', 'Orwion Otel')

# Meta WhatsApp Cloud API Configuration (Production)
META_WHATSAPP_TOKEN = os.environ.get('META_WHATSAPP_TOKEN', '')
META_PHONE_NUMBER_ID = os.environ.get('META_PHONE_NUMBER_ID', '')
META_WEBHOOK_VERIFY_TOKEN = os.environ.get('META_WEBHOOK_VERIFY_TOKEN', 'orwion_crm_webhook_2024')
META_API_VERSION = 'v18.0'
USE_META_API = os.environ.get('USE_META_API', 'false').lower() == 'true'

# Google Places API Configuration
GOOGLE_PLACES_API_KEY = os.environ.get('GOOGLE_PLACES_API_KEY', '')
GOOGLE_PLACE_ID = os.environ.get('GOOGLE_PLACE_ID', '')

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===================== MODELS =====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Literal["admin", "customer", "technician"] = "customer"
    company_id: Optional[str] = None
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    company_id: Optional[str] = None
    phone: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class CompanyCreate(BaseModel):
    name: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    tax_number: Optional[str] = None
    contact_person: Optional[str] = None

class CompanyResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    tax_number: Optional[str] = None
    contact_person: Optional[str] = None
    created_at: str

class AssetCreate(BaseModel):
    name: str
    serial_number: str
    category: Literal["network", "software", "low_voltage", "other"]
    company_id: str
    installation_date: str
    warranty_months: int = 24
    description: Optional[str] = None
    barcode: Optional[str] = None

class AssetResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    serial_number: str
    category: str
    company_id: str
    company_name: Optional[str] = None
    installation_date: str
    warranty_end_date: str
    warranty_months: int
    description: Optional[str] = None
    barcode: Optional[str] = None
    status: str
    created_at: str

class TicketCreate(BaseModel):
    title: str
    description: str
    asset_id: Optional[str] = None
    company_id: str
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    attachments: Optional[List[str]] = []

class TicketUpdate(BaseModel):
    status: Optional[Literal["pending", "assigned", "in_progress", "completed", "cancelled"]] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None

class TicketResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    description: str
    asset_id: Optional[str] = None
    asset_name: Optional[str] = None
    company_id: str
    company_name: Optional[str] = None
    created_by: str
    created_by_name: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    status: str
    priority: str
    attachments: List[str]
    resolution_notes: Optional[str] = None
    created_at: str
    updated_at: str

class ServiceFormCreate(BaseModel):
    ticket_id: str
    work_description: str
    parts_used: Optional[List[dict]] = []
    labor_hours: float = 0
    customer_signature: Optional[str] = None
    technician_notes: Optional[str] = None

class ServiceFormResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    ticket_id: str
    ticket_title: Optional[str] = None
    company_id: str
    company_name: Optional[str] = None
    technician_id: str
    technician_name: Optional[str] = None
    work_description: str
    parts_used: List[dict]
    labor_hours: float
    customer_signature: Optional[str] = None
    technician_notes: Optional[str] = None
    status: str
    created_at: str
    signed_at: Optional[str] = None

class ProposalLineItem(BaseModel):
    description: str
    quantity: int = 1
    unit_price: float
    item_type: Literal["product", "labor", "service"] = "product"

class ProposalCreate(BaseModel):
    title: str
    company_id: str
    line_items: List[ProposalLineItem]
    discount_percent: float = 0
    tax_percent: float = 20
    notes: Optional[str] = None
    valid_until: Optional[str] = None

class ProposalUpdate(BaseModel):
    status: Optional[Literal["draft", "sent", "approved", "rejected", "expired"]] = None
    notes: Optional[str] = None

class ProposalResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    company_id: str
    company_name: Optional[str] = None
    created_by: str
    created_by_name: Optional[str] = None
    line_items: List[dict]
    subtotal: float
    discount_percent: float
    discount_amount: float
    tax_percent: float
    tax_amount: float
    total: float
    status: str
    notes: Optional[str] = None
    valid_until: Optional[str] = None
    created_at: str
    updated_at: str

class NotificationResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: str
    link: Optional[str] = None

class DashboardStats(BaseModel):
    total_tickets: int
    pending_tickets: int
    active_tickets: int
    completed_tickets: int
    total_assets: int
    expiring_warranties: int
    pending_proposals: int
    approved_proposals: int
    total_companies: int
    monthly_revenue: float

# ===================== CRM MODELS =====================

class DepartmentType(str):
    TECHNICAL = "technical"
    FRONT_DESK = "front_desk"
    KITCHEN = "kitchen"
    HOUSEKEEPING = "housekeeping"
    MANAGEMENT = "management"
    OTHER = "other"

class GuestRequestCreate(BaseModel):
    guest_name: str
    room_number: str
    guest_phone: Optional[str] = None  # E.164 format: +905444828905
    original_message: str
    department: Literal["technical", "front_desk", "kitchen", "housekeeping", "management", "other"]
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    source: Literal["manual", "whatsapp", "phone", "email"] = "manual"
    notes: Optional[str] = None

class GuestRequestUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "resolved", "cancelled"]] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    department: Optional[Literal["technical", "front_desk", "kitchen", "housekeeping", "management", "other"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None

class GuestRequestResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    guest_name: str
    room_number: str
    guest_phone: Optional[str] = None
    original_message: str
    translated_message: Optional[str] = None
    detected_language: Optional[str] = None
    department: str
    priority: str
    status: str
    source: str
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    resolution_notes: Optional[str] = None
    notes: Optional[str] = None
    created_at: str
    updated_at: str
    resolved_at: Optional[str] = None
    whatsapp_sent: bool = False

class CRMStatsResponse(BaseModel):
    total_requests: int
    pending_requests: int
    in_progress_requests: int
    resolved_requests: int
    by_department: dict
    by_priority: dict
    avg_resolution_time_hours: float

# ===================== AUTH HELPERS =====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(user: dict = Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

async def require_admin_or_technician(user: dict = Depends(get_current_user)):
    if user["role"] not in ["admin", "technician"]:
        raise HTTPException(status_code=403, detail="Admin or technician access required")
    return user

# ===================== AUTH ROUTES =====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "company_id": user_data.company_id,
        "phone": user_data.phone,
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_access_token({"sub": user_id, "role": user_data.role})
    user_response = UserResponse(
        id=user_id, email=user_data.email, name=user_data.name,
        role=user_data.role, company_id=user_data.company_id,
        phone=user_data.phone, created_at=now
    )
    return TokenResponse(access_token=token, user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"], "role": user["role"]})
    user_response = UserResponse(
        id=user["id"], email=user["email"], name=user["name"],
        role=user["role"], company_id=user.get("company_id"),
        phone=user.get("phone"), created_at=user["created_at"]
    )
    return TokenResponse(access_token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(**user)

# ===================== COMPANY ROUTES =====================

@api_router.post("/companies", response_model=CompanyResponse)
async def create_company(company: CompanyCreate, user: dict = Depends(require_admin)):
    company_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": company_id,
        **company.model_dump(),
        "created_at": now
    }
    await db.companies.insert_one(doc)
    return CompanyResponse(**doc)

@api_router.get("/companies", response_model=List[CompanyResponse])
async def get_companies(user: dict = Depends(get_current_user)):
    if user["role"] == "customer":
        companies = await db.companies.find({"id": user.get("company_id")}, {"_id": 0}).to_list(100)
    else:
        companies = await db.companies.find({}, {"_id": 0}).to_list(1000)
    return [CompanyResponse(**c) for c in companies]

@api_router.get("/companies/{company_id}", response_model=CompanyResponse)
async def get_company(company_id: str, user: dict = Depends(get_current_user)):
    company = await db.companies.find_one({"id": company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return CompanyResponse(**company)

@api_router.put("/companies/{company_id}", response_model=CompanyResponse)
async def update_company(company_id: str, updates: CompanyCreate, user: dict = Depends(require_admin)):
    result = await db.companies.find_one_and_update(
        {"id": company_id},
        {"$set": updates.model_dump()},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Company not found")
    result.pop("_id", None)
    return CompanyResponse(**result)

@api_router.delete("/companies/{company_id}")
async def delete_company(company_id: str, user: dict = Depends(require_admin)):
    result = await db.companies.delete_one({"id": company_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Company not found")
    return {"message": "Company deleted"}

# ===================== USER MANAGEMENT ROUTES =====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(user: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]

@api_router.get("/users/technicians", response_model=List[UserResponse])
async def get_technicians(user: dict = Depends(require_admin_or_technician)):
    technicians = await db.users.find({"role": "technician"}, {"_id": 0, "password": 0}).to_list(100)
    return [UserResponse(**t) for t in technicians]

@api_router.post("/users/create", response_model=UserResponse)
async def create_user(user_data: UserCreate, admin: dict = Depends(require_admin)):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "company_id": user_data.company_id,
        "phone": user_data.phone,
        "created_at": now
    }
    
    await db.users.insert_one(user_doc)
    return UserResponse(**{k: v for k, v in user_doc.items() if k != "password"})

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(require_admin)):
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}

# ===================== ASSET ROUTES =====================

def calculate_warranty_end(installation_date: str, warranty_months: int) -> str:
    try:
        install = datetime.fromisoformat(installation_date.replace('Z', '+00:00'))
        if install.tzinfo is None:
            install = install.replace(tzinfo=timezone.utc)
        end = install + timedelta(days=warranty_months * 30)
        return end.isoformat()
    except Exception:
        return datetime.now(timezone.utc).isoformat()

def get_asset_status(warranty_end: str) -> str:
    try:
        end = datetime.fromisoformat(warranty_end.replace('Z', '+00:00'))
        if end.tzinfo is None:
            end = end.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        days_left = (end - now).days
        if days_left < 0:
            return "warranty_expired"
        elif days_left < 30:
            return "warranty_expiring"
        return "active"
    except Exception:
        return "active"

@api_router.post("/assets", response_model=AssetResponse)
async def create_asset(asset: AssetCreate, user: dict = Depends(require_admin)):
    asset_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    warranty_end = calculate_warranty_end(asset.installation_date, asset.warranty_months)
    
    company = await db.companies.find_one({"id": asset.company_id}, {"_id": 0, "name": 1})
    
    doc = {
        "id": asset_id,
        **asset.model_dump(),
        "warranty_end_date": warranty_end,
        "status": get_asset_status(warranty_end),
        "created_at": now
    }
    await db.assets.insert_one(doc)
    
    return AssetResponse(**doc, company_name=company["name"] if company else None)

@api_router.get("/assets", response_model=List[AssetResponse])
async def get_assets(
    company_id: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if user["role"] == "customer" and user.get("company_id"):
        query["company_id"] = user["company_id"]
    elif company_id:
        query["company_id"] = company_id
    if category:
        query["category"] = category
    if status:
        query["status"] = status
    
    assets = await db.assets.find(query, {"_id": 0}).to_list(1000)
    
    company_ids = list(set(a["company_id"] for a in assets))
    companies = await db.companies.find({"id": {"$in": company_ids}}, {"_id": 0}).to_list(100)
    company_map = {c["id"]: c["name"] for c in companies}
    
    for asset in assets:
        asset["status"] = get_asset_status(asset["warranty_end_date"])
        asset["company_name"] = company_map.get(asset["company_id"])
    
    return [AssetResponse(**a) for a in assets]

@api_router.get("/assets/{asset_id}", response_model=AssetResponse)
async def get_asset(asset_id: str, user: dict = Depends(get_current_user)):
    asset = await db.assets.find_one({"id": asset_id}, {"_id": 0})
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    company = await db.companies.find_one({"id": asset["company_id"]}, {"_id": 0, "name": 1})
    asset["company_name"] = company["name"] if company else None
    asset["status"] = get_asset_status(asset["warranty_end_date"])
    
    return AssetResponse(**asset)

@api_router.put("/assets/{asset_id}", response_model=AssetResponse)
async def update_asset(asset_id: str, updates: AssetCreate, user: dict = Depends(require_admin)):
    warranty_end = calculate_warranty_end(updates.installation_date, updates.warranty_months)
    update_data = {
        **updates.model_dump(),
        "warranty_end_date": warranty_end,
        "status": get_asset_status(warranty_end)
    }
    
    result = await db.assets.find_one_and_update(
        {"id": asset_id},
        {"$set": update_data},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Asset not found")
    result.pop("_id", None)
    
    company = await db.companies.find_one({"id": result["company_id"]}, {"_id": 0, "name": 1})
    result["company_name"] = company["name"] if company else None
    
    return AssetResponse(**result)

@api_router.delete("/assets/{asset_id}")
async def delete_asset(asset_id: str, user: dict = Depends(require_admin)):
    result = await db.assets.delete_one({"id": asset_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Asset not found")
    return {"message": "Asset deleted"}

# ===================== TICKET ROUTES =====================

@api_router.post("/tickets", response_model=TicketResponse)
async def create_ticket(ticket: TicketCreate, user: dict = Depends(get_current_user)):
    ticket_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": ticket_id,
        **ticket.model_dump(),
        "created_by": user["id"],
        "assigned_to": None,
        "status": "pending",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now
    }
    await db.tickets.insert_one(doc)
    
    company = await db.companies.find_one({"id": ticket.company_id}, {"_id": 0, "name": 1})
    asset = await db.assets.find_one({"id": ticket.asset_id}, {"_id": 0, "name": 1}) if ticket.asset_id else None
    
    response_doc = {**doc}
    response_doc["company_name"] = company["name"] if company else None
    response_doc["asset_name"] = asset["name"] if asset else None
    response_doc["created_by_name"] = user["name"]
    response_doc["assigned_to_name"] = None
    
    await create_notification(
        user_id="admin",
        title="Yeni Servis Talebi",
        message=f"{user['name']} yeni bir servis talebi oluşturdu: {ticket.title}",
        notification_type="ticket",
        link=f"/tickets/{ticket_id}"
    )
    
    return TicketResponse(**response_doc)

@api_router.get("/tickets", response_model=List[TicketResponse])
async def get_tickets(
    status: Optional[str] = None,
    company_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if user["role"] == "customer" and user.get("company_id"):
        query["company_id"] = user["company_id"]
    elif user["role"] == "technician":
        query["assigned_to"] = user["id"]
    elif company_id:
        query["company_id"] = company_id
    
    if status:
        query["status"] = status
    if assigned_to and user["role"] == "admin":
        query["assigned_to"] = assigned_to
    
    tickets = await db.tickets.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    company_ids = list(set(t["company_id"] for t in tickets))
    companies = await db.companies.find({"id": {"$in": company_ids}}, {"_id": 0}).to_list(100)
    company_map = {c["id"]: c["name"] for c in companies}
    
    user_ids = list(set([t["created_by"] for t in tickets] + [t["assigned_to"] for t in tickets if t["assigned_to"]]))
    users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    user_map = {u["id"]: u["name"] for u in users}
    
    asset_ids = [t["asset_id"] for t in tickets if t.get("asset_id")]
    assets = await db.assets.find({"id": {"$in": asset_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    asset_map = {a["id"]: a["name"] for a in assets}
    
    for ticket in tickets:
        ticket["company_name"] = company_map.get(ticket["company_id"])
        ticket["created_by_name"] = user_map.get(ticket["created_by"])
        ticket["assigned_to_name"] = user_map.get(ticket["assigned_to"]) if ticket["assigned_to"] else None
        ticket["asset_name"] = asset_map.get(ticket.get("asset_id")) if ticket.get("asset_id") else None
    
    return [TicketResponse(**t) for t in tickets]

@api_router.get("/tickets/{ticket_id}", response_model=TicketResponse)
async def get_ticket(ticket_id: str, user: dict = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    company = await db.companies.find_one({"id": ticket["company_id"]}, {"_id": 0, "name": 1})
    creator = await db.users.find_one({"id": ticket["created_by"]}, {"_id": 0, "name": 1})
    assignee = await db.users.find_one({"id": ticket["assigned_to"]}, {"_id": 0, "name": 1}) if ticket["assigned_to"] else None
    asset = await db.assets.find_one({"id": ticket.get("asset_id")}, {"_id": 0, "name": 1}) if ticket.get("asset_id") else None
    
    ticket["company_name"] = company["name"] if company else None
    ticket["created_by_name"] = creator["name"] if creator else None
    ticket["assigned_to_name"] = assignee["name"] if assignee else None
    ticket["asset_name"] = asset["name"] if asset else None
    
    return TicketResponse(**ticket)

@api_router.put("/tickets/{ticket_id}", response_model=TicketResponse)
async def update_ticket(ticket_id: str, updates: TicketUpdate, user: dict = Depends(require_admin_or_technician)):
    now = datetime.now(timezone.utc).isoformat()
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data["updated_at"] = now
    
    ticket = await db.tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    result = await db.tickets.find_one_and_update(
        {"id": ticket_id},
        {"$set": update_data},
        return_document=True
    )
    result.pop("_id", None)
    
    company = await db.companies.find_one({"id": result["company_id"]}, {"_id": 0, "name": 1})
    creator = await db.users.find_one({"id": result["created_by"]}, {"_id": 0, "name": 1})
    assignee = await db.users.find_one({"id": result["assigned_to"]}, {"_id": 0, "name": 1}) if result["assigned_to"] else None
    asset = await db.assets.find_one({"id": result.get("asset_id")}, {"_id": 0, "name": 1}) if result.get("asset_id") else None
    
    result["company_name"] = company["name"] if company else None
    result["created_by_name"] = creator["name"] if creator else None
    result["assigned_to_name"] = assignee["name"] if assignee else None
    result["asset_name"] = asset["name"] if asset else None
    
    if updates.status:
        await create_notification(
            user_id=ticket["created_by"],
            title="Servis Talebi Güncellendi",
            message=f"Servis talebiniz güncellendi: {result['title']} - Durum: {updates.status}",
            notification_type="ticket",
            link=f"/tickets/{ticket_id}"
        )
    
    return TicketResponse(**result)

@api_router.delete("/tickets/{ticket_id}")
async def delete_ticket(ticket_id: str, user: dict = Depends(require_admin)):
    result = await db.tickets.delete_one({"id": ticket_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"message": "Ticket deleted"}

# ===================== SERVICE FORM ROUTES =====================

@api_router.post("/service-forms", response_model=ServiceFormResponse)
async def create_service_form(form: ServiceFormCreate, user: dict = Depends(require_admin_or_technician)):
    form_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    ticket = await db.tickets.find_one({"id": form.ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    company = await db.companies.find_one({"id": ticket["company_id"]}, {"_id": 0, "name": 1})
    
    doc = {
        "id": form_id,
        **form.model_dump(),
        "company_id": ticket["company_id"],
        "technician_id": user["id"],
        "status": "draft" if not form.customer_signature else "signed",
        "created_at": now,
        "signed_at": now if form.customer_signature else None
    }
    await db.service_forms.insert_one(doc)
    
    if form.customer_signature:
        await db.tickets.update_one({"id": form.ticket_id}, {"$set": {"status": "completed", "updated_at": now}})
    
    response_doc = {**doc}
    response_doc["ticket_title"] = ticket["title"]
    response_doc["company_name"] = company["name"] if company else None
    response_doc["technician_name"] = user["name"]
    
    return ServiceFormResponse(**response_doc)

@api_router.get("/service-forms", response_model=List[ServiceFormResponse])
async def get_service_forms(
    company_id: Optional[str] = None,
    ticket_id: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if user["role"] == "customer" and user.get("company_id"):
        query["company_id"] = user["company_id"]
    elif company_id:
        query["company_id"] = company_id
    if ticket_id:
        query["ticket_id"] = ticket_id
    
    forms = await db.service_forms.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    ticket_ids = [f["ticket_id"] for f in forms]
    tickets = await db.tickets.find({"id": {"$in": ticket_ids}}, {"_id": 0, "id": 1, "title": 1}).to_list(100)
    ticket_map = {t["id"]: t["title"] for t in tickets}
    
    company_ids = list(set(f["company_id"] for f in forms))
    companies = await db.companies.find({"id": {"$in": company_ids}}, {"_id": 0}).to_list(100)
    company_map = {c["id"]: c["name"] for c in companies}
    
    tech_ids = list(set(f["technician_id"] for f in forms))
    technicians = await db.users.find({"id": {"$in": tech_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    tech_map = {t["id"]: t["name"] for t in technicians}
    
    for form in forms:
        form["ticket_title"] = ticket_map.get(form["ticket_id"])
        form["company_name"] = company_map.get(form["company_id"])
        form["technician_name"] = tech_map.get(form["technician_id"])
    
    return [ServiceFormResponse(**f) for f in forms]

@api_router.put("/service-forms/{form_id}/sign", response_model=ServiceFormResponse)
async def sign_service_form(form_id: str, signature: str = Form(...), user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    result = await db.service_forms.find_one_and_update(
        {"id": form_id},
        {"$set": {"customer_signature": signature, "status": "signed", "signed_at": now}},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Service form not found")
    result.pop("_id", None)
    
    await db.tickets.update_one({"id": result["ticket_id"]}, {"$set": {"status": "completed", "updated_at": now}})
    
    ticket = await db.tickets.find_one({"id": result["ticket_id"]}, {"_id": 0, "title": 1})
    company = await db.companies.find_one({"id": result["company_id"]}, {"_id": 0, "name": 1})
    technician = await db.users.find_one({"id": result["technician_id"]}, {"_id": 0, "name": 1})
    
    result["ticket_title"] = ticket["title"] if ticket else None
    result["company_name"] = company["name"] if company else None
    result["technician_name"] = technician["name"] if technician else None
    
    return ServiceFormResponse(**result)

# ===================== PROPOSAL ROUTES =====================

@api_router.post("/proposals", response_model=ProposalResponse)
async def create_proposal(proposal: ProposalCreate, user: dict = Depends(require_admin)):
    proposal_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    line_items = [item.model_dump() for item in proposal.line_items]
    subtotal = sum(item["quantity"] * item["unit_price"] for item in line_items)
    discount_amount = subtotal * (proposal.discount_percent / 100)
    taxable = subtotal - discount_amount
    tax_amount = taxable * (proposal.tax_percent / 100)
    total = taxable + tax_amount
    
    company = await db.companies.find_one({"id": proposal.company_id}, {"_id": 0, "name": 1})
    
    doc = {
        "id": proposal_id,
        "title": proposal.title,
        "company_id": proposal.company_id,
        "created_by": user["id"],
        "line_items": line_items,
        "subtotal": round(subtotal, 2),
        "discount_percent": proposal.discount_percent,
        "discount_amount": round(discount_amount, 2),
        "tax_percent": proposal.tax_percent,
        "tax_amount": round(tax_amount, 2),
        "total": round(total, 2),
        "status": "draft",
        "notes": proposal.notes,
        "valid_until": proposal.valid_until,
        "created_at": now,
        "updated_at": now
    }
    await db.proposals.insert_one(doc)
    
    response_doc = {**doc}
    response_doc["company_name"] = company["name"] if company else None
    response_doc["created_by_name"] = user["name"]
    
    return ProposalResponse(**response_doc)

@api_router.get("/proposals", response_model=List[ProposalResponse])
async def get_proposals(
    status: Optional[str] = None,
    company_id: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if user["role"] == "customer" and user.get("company_id"):
        query["company_id"] = user["company_id"]
    elif company_id:
        query["company_id"] = company_id
    if status:
        query["status"] = status
    
    proposals = await db.proposals.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    company_ids = list(set(p["company_id"] for p in proposals))
    companies = await db.companies.find({"id": {"$in": company_ids}}, {"_id": 0}).to_list(100)
    company_map = {c["id"]: c["name"] for c in companies}
    
    user_ids = list(set(p["created_by"] for p in proposals))
    users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
    user_map = {u["id"]: u["name"] for u in users}
    
    for proposal in proposals:
        proposal["company_name"] = company_map.get(proposal["company_id"])
        proposal["created_by_name"] = user_map.get(proposal["created_by"])
    
    return [ProposalResponse(**p) for p in proposals]

@api_router.get("/proposals/{proposal_id}", response_model=ProposalResponse)
async def get_proposal(proposal_id: str, user: dict = Depends(get_current_user)):
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    company = await db.companies.find_one({"id": proposal["company_id"]}, {"_id": 0, "name": 1})
    creator = await db.users.find_one({"id": proposal["created_by"]}, {"_id": 0, "name": 1})
    
    proposal["company_name"] = company["name"] if company else None
    proposal["created_by_name"] = creator["name"] if creator else None
    
    return ProposalResponse(**proposal)

@api_router.put("/proposals/{proposal_id}", response_model=ProposalResponse)
async def update_proposal(proposal_id: str, updates: ProposalUpdate, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    proposal = await db.proposals.find_one({"id": proposal_id}, {"_id": 0})
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data["updated_at"] = now
    
    result = await db.proposals.find_one_and_update(
        {"id": proposal_id},
        {"$set": update_data},
        return_document=True
    )
    result.pop("_id", None)
    
    company = await db.companies.find_one({"id": result["company_id"]}, {"_id": 0, "name": 1})
    creator = await db.users.find_one({"id": result["created_by"]}, {"_id": 0, "name": 1})
    
    result["company_name"] = company["name"] if company else None
    result["created_by_name"] = creator["name"] if creator else None
    
    if updates.status:
        await create_notification(
            user_id=proposal["created_by"],
            title="Teklif Güncellendi",
            message=f"Teklif durumu güncellendi: {result['title']} - {updates.status}",
            notification_type="proposal",
            link=f"/proposals/{proposal_id}"
        )
    
    return ProposalResponse(**result)

@api_router.delete("/proposals/{proposal_id}")
async def delete_proposal(proposal_id: str, user: dict = Depends(require_admin)):
    result = await db.proposals.delete_one({"id": proposal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return {"message": "Proposal deleted"}

# ===================== NOTIFICATION ROUTES =====================

async def create_notification(user_id: str, title: str, message: str, notification_type: str, link: Optional[str] = None):
    notification_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": notification_id,
        "user_id": user_id,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": False,
        "link": link,
        "created_at": now
    }
    await db.notifications.insert_one(doc)

@api_router.get("/notifications", response_model=List[NotificationResponse])
async def get_notifications(user: dict = Depends(get_current_user)):
    query = {"$or": [{"user_id": user["id"]}, {"user_id": "admin"}]} if user["role"] == "admin" else {"user_id": user["id"]}
    notifications = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [NotificationResponse(**n) for n in notifications]

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, user: dict = Depends(get_current_user)):
    result = await db.notifications.update_one({"id": notification_id}, {"$set": {"is_read": True}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_read(user: dict = Depends(get_current_user)):
    query = {"$or": [{"user_id": user["id"]}, {"user_id": "admin"}]} if user["role"] == "admin" else {"user_id": user["id"]}
    await db.notifications.update_many(query, {"$set": {"is_read": True}})
    return {"message": "All notifications marked as read"}

# ===================== DASHBOARD ROUTES =====================

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    query = {}
    if user["role"] == "customer" and user.get("company_id"):
        query["company_id"] = user["company_id"]
    
    total_tickets = await db.tickets.count_documents(query)
    pending_tickets = await db.tickets.count_documents({**query, "status": "pending"})
    active_tickets = await db.tickets.count_documents({**query, "status": {"$in": ["assigned", "in_progress"]}})
    completed_tickets = await db.tickets.count_documents({**query, "status": "completed"})
    
    total_assets = await db.assets.count_documents(query)
    
    now = datetime.now(timezone.utc)
    thirty_days = (now + timedelta(days=30)).isoformat()
    assets = await db.assets.find(query, {"_id": 0, "warranty_end_date": 1}).to_list(1000)
    expiring_warranties = sum(1 for a in assets if a.get("warranty_end_date") and a["warranty_end_date"] <= thirty_days)
    
    pending_proposals = await db.proposals.count_documents({**query, "status": {"$in": ["draft", "sent"]}})
    approved_proposals = await db.proposals.count_documents({**query, "status": "approved"})
    
    total_companies = await db.companies.count_documents({})
    
    approved = await db.proposals.find({**query, "status": "approved"}, {"_id": 0, "total": 1}).to_list(1000)
    monthly_revenue = sum(p.get("total", 0) for p in approved)
    
    return DashboardStats(
        total_tickets=total_tickets,
        pending_tickets=pending_tickets,
        active_tickets=active_tickets,
        completed_tickets=completed_tickets,
        total_assets=total_assets,
        expiring_warranties=expiring_warranties,
        pending_proposals=pending_proposals,
        approved_proposals=approved_proposals,
        total_companies=total_companies,
        monthly_revenue=monthly_revenue
    )

# ===================== FILE UPLOAD =====================

@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    file_id = str(uuid.uuid4())
    content = await file.read()
    encoded = base64.b64encode(content).decode('utf-8')
    
    doc = {
        "id": file_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "data": encoded,
        "uploaded_by": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.files.insert_one(doc)
    
    return {"file_id": file_id, "filename": file.filename}

@api_router.get("/files/{file_id}")
async def get_file(file_id: str):
    file_doc = await db.files.find_one({"id": file_id}, {"_id": 0})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    return file_doc

# ===================== INVENTORY (KVKK) ROUTES =====================

class InventoryItemCreate(BaseModel):
    company_id: str
    device_type: Literal["pc", "laptop", "printer", "scanner", "server", "network", "other"]
    device_name: str
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    ip_address: Optional[str] = None
    user_name: Optional[str] = None  # PC kullanıcı adı soyadı
    username: Optional[str] = None   # Windows kullanıcı adı
    password: Optional[str] = None   # PC şifresi (encrypted)
    location: Optional[str] = None
    notes: Optional[str] = None
    quantity: int = 1

class InventoryItemResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    company_id: str
    company_name: Optional[str] = None
    device_type: str
    device_name: str
    brand: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    mac_address: Optional[str] = None
    ip_address: Optional[str] = None
    user_name: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    quantity: int
    created_at: str
    updated_at: str

@api_router.post("/inventory", response_model=InventoryItemResponse)
async def create_inventory_item(item: InventoryItemCreate, user: dict = Depends(require_admin)):
    item_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    company = await db.companies.find_one({"id": item.company_id}, {"_id": 0, "name": 1})
    
    doc = {
        "id": item_id,
        **item.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    await db.inventory.insert_one(doc)
    
    return InventoryItemResponse(**doc, company_name=company["name"] if company else None)

@api_router.get("/inventory", response_model=List[InventoryItemResponse])
async def get_inventory(
    company_id: Optional[str] = None,
    device_type: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if user["role"] == "customer" and user.get("company_id"):
        query["company_id"] = user["company_id"]
    elif company_id:
        query["company_id"] = company_id
    if device_type:
        query["device_type"] = device_type
    
    items = await db.inventory.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    company_ids = list(set(i["company_id"] for i in items))
    companies = await db.companies.find({"id": {"$in": company_ids}}, {"_id": 0}).to_list(100)
    company_map = {c["id"]: c["name"] for c in companies}
    
    for item in items:
        item["company_name"] = company_map.get(item["company_id"])
    
    return [InventoryItemResponse(**i) for i in items]

@api_router.get("/inventory/{item_id}", response_model=InventoryItemResponse)
async def get_inventory_item(item_id: str, user: dict = Depends(get_current_user)):
    item = await db.inventory.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    
    company = await db.companies.find_one({"id": item["company_id"]}, {"_id": 0, "name": 1})
    item["company_name"] = company["name"] if company else None
    
    return InventoryItemResponse(**item)

@api_router.put("/inventory/{item_id}", response_model=InventoryItemResponse)
async def update_inventory_item(item_id: str, updates: InventoryItemCreate, user: dict = Depends(require_admin)):
    now = datetime.now(timezone.utc).isoformat()
    update_data = {**updates.model_dump(), "updated_at": now}
    
    result = await db.inventory.find_one_and_update(
        {"id": item_id},
        {"$set": update_data},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    result.pop("_id", None)
    
    company = await db.companies.find_one({"id": result["company_id"]}, {"_id": 0, "name": 1})
    result["company_name"] = company["name"] if company else None
    
    return InventoryItemResponse(**result)

@api_router.delete("/inventory/{item_id}")
async def delete_inventory_item(item_id: str, user: dict = Depends(require_admin)):
    result = await db.inventory.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return {"message": "Inventory item deleted"}

# ===================== HEALTH CHECK =====================

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# ===================== CRM (HOTEL) ROUTES =====================

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

async def translate_message_to_turkish(message: str) -> dict:
    """Translate guest message to Turkish using AI"""
    if not EMERGENT_LLM_KEY:
        return {"translated": message, "detected_language": "unknown"}
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"translate-{uuid.uuid4()}",
            system_message="You are a translation assistant. You detect languages and translate messages to Turkish."
        ).with_model("anthropic", "claude-4-sonnet-20250514")
        
        prompt = f"""Analyze the following hotel guest message:
1. Detect the language of the message
2. If it's not in Turkish, translate it to Turkish
3. If it's already in Turkish, just return the original message

Return your response in this exact JSON format:
{{"detected_language": "detected language name", "translated_message": "Turkish translation or original if already Turkish"}}

Guest message: {message}"""
        
        user_msg = UserMessage(text=prompt)
        response = await chat.send_message(user_msg)
        
        import json
        import re
        json_match = re.search(r'\{[^{}]*\}', response)
        if json_match:
            result = json.loads(json_match.group())
            return {
                "translated": result.get("translated_message", message),
                "detected_language": result.get("detected_language", "unknown")
            }
        return {"translated": message, "detected_language": "unknown"}
    except Exception as e:
        logger.error(f"Translation error: {e}")
        return {"translated": message, "detected_language": "error"}

# ===================== WHATSAPP SERVICE =====================

def format_phone_number(phone: str) -> str:
    """Format phone number to E.164 format for WhatsApp"""
    if not phone:
        return ""
    # Remove spaces, dashes, parentheses
    cleaned = ''.join(c for c in phone if c.isdigit() or c == '+')
    # Add + if not present
    if not cleaned.startswith('+'):
        # Assume Turkey if no country code
        if cleaned.startswith('0'):
            cleaned = '+90' + cleaned[1:]
        else:
            cleaned = '+90' + cleaned
    return cleaned

async def send_whatsapp_message(to_phone: str, message: str) -> dict:
    """Send WhatsApp message via Meta Cloud API or Twilio"""
    formatted_phone = format_phone_number(to_phone)
    if not formatted_phone:
        return {"status": "error", "reason": "Invalid phone number"}
    
    # Use Meta API if configured
    if USE_META_API and META_WHATSAPP_TOKEN and META_PHONE_NUMBER_ID:
        return await send_whatsapp_via_meta(formatted_phone, message)
    
    # Fallback to Twilio
    if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN:
        return await send_whatsapp_via_twilio(formatted_phone, message)
    
    logger.warning("No WhatsApp provider configured")
    return {"status": "skipped", "reason": "No WhatsApp provider configured"}

async def send_whatsapp_via_meta(to_phone: str, message: str) -> dict:
    """Send WhatsApp message via Meta Cloud API"""
    try:
        # Remove + for Meta API
        phone_number = to_phone.lstrip('+')
        
        url = f"https://graph.facebook.com/{META_API_VERSION}/{META_PHONE_NUMBER_ID}/messages"
        headers = {
            "Authorization": f"Bearer {META_WHATSAPP_TOKEN}",
            "Content-Type": "application/json"
        }
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": phone_number,
            "type": "text",
            "text": {"body": message}
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(url, headers=headers, json=payload)
            data = response.json()
            
            if response.status_code == 200:
                message_id = data.get("messages", [{}])[0].get("id", "")
                logger.info(f"Meta WhatsApp sent successfully. ID: {message_id}")
                
                await db.whatsapp_logs.insert_one({
                    "id": str(uuid.uuid4()),
                    "to_phone": to_phone,
                    "message": message,
                    "message_id": message_id,
                    "provider": "meta",
                    "status": "sent",
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
                
                return {"status": "sent", "message_id": message_id, "provider": "meta"}
            else:
                error = data.get("error", {}).get("message", "Unknown error")
                logger.error(f"Meta WhatsApp error: {error}")
                return {"status": "error", "reason": error, "provider": "meta"}
                
    except Exception as e:
        logger.error(f"Meta WhatsApp error: {e}")
        return {"status": "error", "reason": str(e), "provider": "meta"}

async def send_whatsapp_via_twilio(to_phone: str, message: str) -> dict:
    """Send WhatsApp message via Twilio"""
    try:
        twilio_client = TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        whatsapp_to = f"whatsapp:{to_phone}"
        
        logger.info(f"Sending WhatsApp to {whatsapp_to}")
        
        sent_message = twilio_client.messages.create(
            body=message,
            from_=TWILIO_WHATSAPP_NUMBER,
            to=whatsapp_to
        )
        
        logger.info(f"WhatsApp sent successfully. SID: {sent_message.sid}")
        
        # Log message to database
        await db.whatsapp_logs.insert_one({
            "id": str(uuid.uuid4()),
            "to_phone": to_phone,
            "message": message,
            "message_sid": sent_message.sid,
            "provider": "twilio",
            "status": "sent",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        return {"status": "sent", "message_sid": sent_message.sid, "provider": "twilio"}
    
    except TwilioRestException as e:
        logger.error(f"Twilio error: {e}")
        return {"status": "error", "reason": str(e), "provider": "twilio"}
    except Exception as e:
        logger.error(f"WhatsApp send error: {e}")
        return {"status": "error", "reason": str(e), "provider": "twilio"}

def get_department_label(dept: str) -> str:
    """Get Turkish label for department"""
    labels = {
        "technical": "Teknik Servis",
        "front_desk": "Resepsiyon",
        "kitchen": "Mutfak",
        "housekeeping": "Kat Hizmetleri",
        "management": "Yönetim",
        "other": "Genel"
    }
    return labels.get(dept, dept)

def get_status_label(status: str) -> str:
    """Get Turkish label for status"""
    labels = {
        "pending": "Beklemede",
        "in_progress": "İşleme Alındı",
        "resolved": "Çözüldü",
        "cancelled": "İptal Edildi"
    }
    return labels.get(status, status)

@api_router.post("/crm/requests", response_model=GuestRequestResponse)
async def create_guest_request(request: GuestRequestCreate, background_tasks: BackgroundTasks, user: dict = Depends(get_current_user)):
    request_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Translate message to Turkish if needed
    translation = await translate_message_to_turkish(request.original_message)
    
    doc = {
        "id": request_id,
        **request.model_dump(),
        "translated_message": translation["translated"],
        "detected_language": translation["detected_language"],
        "status": "pending",
        "assigned_to": None,
        "resolution_notes": None,
        "whatsapp_sent": False,
        "created_at": now,
        "updated_at": now,
        "resolved_at": None
    }
    await db.crm_requests.insert_one(doc)
    
    # Send WhatsApp notification to guest if phone provided
    if request.guest_phone:
        dept_label = get_department_label(request.department)
        guest_message = f"""🏨 {HOTEL_NAME}

Sayın {request.guest_name},

Oda {request.room_number} için talebiniz alınmıştır.

📋 Departman: {dept_label}
📝 Talebiniz: {request.original_message[:100]}{'...' if len(request.original_message) > 100 else ''}

En kısa sürede ilgileneceğiz. Teşekkür ederiz! 🙏"""
        
        # Send in background to not block response
        async def send_guest_notification():
            result = await send_whatsapp_message(request.guest_phone, guest_message)
            if result.get("status") == "sent":
                await db.crm_requests.update_one(
                    {"id": request_id},
                    {"$set": {"whatsapp_sent": True}}
                )
        
        background_tasks.add_task(send_guest_notification)
    
    return GuestRequestResponse(**doc)

@api_router.get("/crm/requests", response_model=List[GuestRequestResponse])
async def get_guest_requests(
    status: Optional[str] = None,
    department: Optional[str] = None,
    priority: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if department:
        query["department"] = department
    if priority:
        query["priority"] = priority
    if date_from:
        query["created_at"] = {"$gte": date_from}
    if date_to:
        if "created_at" in query:
            query["created_at"]["$lte"] = date_to
        else:
            query["created_at"] = {"$lte": date_to}
    
    requests = await db.crm_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    # Get assigned user names
    assigned_ids = [r["assigned_to"] for r in requests if r.get("assigned_to")]
    if assigned_ids:
        users = await db.users.find({"id": {"$in": assigned_ids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)
        user_map = {u["id"]: u["name"] for u in users}
        for req in requests:
            req["assigned_to_name"] = user_map.get(req.get("assigned_to"))
    
    return [GuestRequestResponse(**r) for r in requests]

@api_router.get("/crm/requests/{request_id}", response_model=GuestRequestResponse)
async def get_guest_request(request_id: str, user: dict = Depends(get_current_user)):
    request = await db.crm_requests.find_one({"id": request_id}, {"_id": 0})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request.get("assigned_to"):
        assigned = await db.users.find_one({"id": request["assigned_to"]}, {"_id": 0, "name": 1})
        request["assigned_to_name"] = assigned["name"] if assigned else None
    
    return GuestRequestResponse(**request)

@api_router.put("/crm/requests/{request_id}", response_model=GuestRequestResponse)
async def update_guest_request(request_id: str, updates: GuestRequestUpdate, background_tasks: BackgroundTasks, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data["updated_at"] = now
    
    # Get existing request first
    existing = await db.crm_requests.find_one({"id": request_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Request not found")
    
    old_status = existing.get("status")
    
    # Set resolved_at if status is resolved
    if updates.status == "resolved":
        update_data["resolved_at"] = now
    
    result = await db.crm_requests.find_one_and_update(
        {"id": request_id},
        {"$set": update_data},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Request not found")
    result.pop("_id", None)
    
    if result.get("assigned_to"):
        assigned = await db.users.find_one({"id": result["assigned_to"]}, {"_id": 0, "name": 1})
        result["assigned_to_name"] = assigned["name"] if assigned else None
    
    # Send WhatsApp notification if status changed and guest has phone
    if updates.status and updates.status != old_status and result.get("guest_phone"):
        status_label = get_status_label(updates.status)
        
        if updates.status == "in_progress":
            status_message = f"""🏨 {HOTEL_NAME}

Sayın {result['guest_name']},

Oda {result['room_number']} için talebiniz işleme alınmıştır. ✅

Ekibimiz en kısa sürede sizinle ilgilenecektir.

İyi günler dileriz! 🙏"""
        
        elif updates.status == "resolved":
            resolution = updates.resolution_notes or "Talebiniz başarıyla çözümlenmiştir."
            status_message = f"""🏨 {HOTEL_NAME}

Sayın {result['guest_name']},

Oda {result['room_number']} için talebiniz çözülmüştür! ✅

📝 Çözüm: {resolution}

Bizi tercih ettiğiniz için teşekkür ederiz. İyi günler! 🙏"""
        
        elif updates.status == "cancelled":
            status_message = f"""🏨 {HOTEL_NAME}

Sayın {result['guest_name']},

Oda {result['room_number']} için talebiniz iptal edilmiştir.

Herhangi bir sorunuz olursa resepsiyonla iletişime geçebilirsiniz.

İyi günler! 🙏"""
        else:
            status_message = None
        
        if status_message:
            background_tasks.add_task(send_whatsapp_message, result["guest_phone"], status_message)
    
    return GuestRequestResponse(**result)

@api_router.delete("/crm/requests/{request_id}")
async def delete_guest_request(request_id: str, user: dict = Depends(require_admin)):
    result = await db.crm_requests.delete_one({"id": request_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request deleted"}

@api_router.get("/crm/stats", response_model=CRMStatsResponse)
async def get_crm_stats(
    period: Literal["daily", "weekly", "monthly"] = "daily",
    user: dict = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)
    
    if period == "daily":
        start_date = (now - timedelta(days=1)).isoformat()
    elif period == "weekly":
        start_date = (now - timedelta(days=7)).isoformat()
    else:
        start_date = (now - timedelta(days=30)).isoformat()
    
    query = {"created_at": {"$gte": start_date}}
    
    requests = await db.crm_requests.find(query, {"_id": 0}).to_list(10000)
    
    total = len(requests)
    pending = sum(1 for r in requests if r.get("status") == "pending")
    in_progress = sum(1 for r in requests if r.get("status") == "in_progress")
    resolved = sum(1 for r in requests if r.get("status") == "resolved")
    
    # Count by department
    by_department = {}
    for r in requests:
        dept = r.get("department", "other")
        by_department[dept] = by_department.get(dept, 0) + 1
    
    # Count by priority
    by_priority = {}
    for r in requests:
        prio = r.get("priority", "medium")
        by_priority[prio] = by_priority.get(prio, 0) + 1
    
    # Calculate average resolution time
    resolution_times = []
    for r in requests:
        if r.get("resolved_at") and r.get("created_at"):
            try:
                created = datetime.fromisoformat(r["created_at"].replace('Z', '+00:00'))
                resolved_time = datetime.fromisoformat(r["resolved_at"].replace('Z', '+00:00'))
                diff = (resolved_time - created).total_seconds() / 3600
                resolution_times.append(diff)
            except Exception:
                pass
    
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    return CRMStatsResponse(
        total_requests=total,
        pending_requests=pending,
        in_progress_requests=in_progress,
        resolved_requests=resolved,
        by_department=by_department,
        by_priority=by_priority,
        avg_resolution_time_hours=round(avg_resolution, 2)
    )

@api_router.post("/crm/translate")
async def translate_text(text: str = Form(...), user: dict = Depends(get_current_user)):
    """Manually translate a text to Turkish"""
    result = await translate_message_to_turkish(text)
    return result

# ===================== CRM GUESTS =====================

class GuestCreate(BaseModel):
    name: str
    room_number: str
    phone: Optional[str] = None
    email: Optional[str] = None
    check_in_date: Optional[str] = None
    check_out_date: Optional[str] = None
    notes: Optional[str] = None

@api_router.get("/crm/guests")
async def get_guests(user: dict = Depends(get_current_user)):
    guests = await db.crm_guests.find({}, {"_id": 0}).sort("check_in_date", -1).to_list(1000)
    return guests

@api_router.post("/crm/guests")
async def create_guest(guest: GuestCreate, background_tasks: BackgroundTasks, user: dict = Depends(get_current_user)):
    guest_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": guest_id,
        **guest.model_dump(),
        "welcome_sent": False,
        "created_at": now,
    }
    await db.crm_guests.insert_one(doc)
    
    # Send welcome WhatsApp if phone provided
    if guest.phone:
        welcome_message = f"""🏨 {HOTEL_NAME}

Sayın {guest.name},

Otelimize hoş geldiniz! 🌟

Oda {guest.room_number}'de konforunuz için elimizden gelenin en iyisini yapacağız.

Konaklama süreniz boyunca tüm istek, talep ve şikayetlerinizi bu numaradan bize iletebilirsiniz. Size en kısa sürede yardımcı olacağız.

İyi tatiller dileriz! 🌴"""
        
        async def send_welcome():
            result = await send_whatsapp_message(guest.phone, welcome_message)
            if result.get("status") == "sent":
                await db.crm_guests.update_one(
                    {"id": guest_id},
                    {"$set": {"welcome_sent": True}}
                )
        
        background_tasks.add_task(send_welcome)
    
    doc.pop("_id", None)
    return doc

@api_router.post("/crm/guests/{guest_id}/welcome")
async def send_guest_welcome(guest_id: str, user: dict = Depends(get_current_user)):
    guest = await db.crm_guests.find_one({"id": guest_id}, {"_id": 0})
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    
    if not guest.get("phone"):
        raise HTTPException(status_code=400, detail="Guest has no phone number")
    
    welcome_message = f"""🏨 {HOTEL_NAME}

Sayın {guest['name']},

Otelimize hoş geldiniz! 🌟

Oda {guest['room_number']}'de konforunuz için elimizden gelenin en iyisini yapacağız.

Konaklama süreniz boyunca tüm istek, talep ve şikayetlerinizi bu numaradan bize iletebilirsiniz.

İyi tatiller dileriz! 🌴"""
    
    result = await send_whatsapp_message(guest["phone"], welcome_message)
    if result.get("status") == "sent":
        await db.crm_guests.update_one(
            {"id": guest_id},
            {"$set": {"welcome_sent": True}}
        )
        return {"message": "Welcome message sent"}
    else:
        raise HTTPException(status_code=500, detail=result.get("reason", "Failed to send"))

# ===================== BAR STOCK =====================

class BarStockItem(BaseModel):
    product_name: str
    unit: str = "Adet"
    yesterday_remaining: float = 0
    received: float = 0
    today_count: float = 0
    consumption: float = 0
    unit_price_tl: float = 0
    total_cost_tl: float = 0
    total_cost_eur: float = 0

class BarStockCreate(BaseModel):
    date: str
    euro_rate: float = 35.5
    items: List[BarStockItem]

@api_router.get("/bar-stock/{bar_id}")
async def get_bar_stock(bar_id: str, date: str = None, user: dict = Depends(get_current_user)):
    if not date:
        date = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    stock = await db.bar_stocks.find_one({"bar_id": bar_id, "date": date}, {"_id": 0})
    if stock:
        return stock
    return {"bar_id": bar_id, "date": date, "items": [], "euro_rate": 35.5}

@api_router.post("/bar-stock/{bar_id}")
async def save_bar_stock(bar_id: str, data: BarStockCreate, user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    
    # Upsert - varsa güncelle, yoksa ekle
    await db.bar_stocks.update_one(
        {"bar_id": bar_id, "date": data.date},
        {"$set": {
            "bar_id": bar_id,
            "date": data.date,
            "euro_rate": data.euro_rate,
            "items": [item.model_dump() for item in data.items],
            "updated_at": now,
            "updated_by": user.get("id")
        }},
        upsert=True
    )
    
    return {"message": "Stock saved successfully"}

@api_router.get("/bar-stock/{bar_id}/export")
async def export_bar_stock(bar_id: str, date: str, format: str = "xlsx", user: dict = Depends(get_current_user)):
    stock = await db.bar_stocks.find_one({"bar_id": bar_id, "date": date}, {"_id": 0})
    if not stock or not stock.get("items"):
        raise HTTPException(status_code=404, detail="Stock data not found")
    
    # For now, return a simple message - full export implementation would need openpyxl/reportlab
    raise HTTPException(status_code=501, detail="Export feature coming soon")

# ===================== GUEST RESERVATIONS =====================

class ReservationCreate(BaseModel):
    guest_name: str
    room_number: str
    phone: Optional[str] = None
    restaurant: str = "main"
    date: str
    time: str
    guests_count: int = 2
    notes: Optional[str] = None
    status: Optional[str] = "pending"

RESTAURANT_NAMES = {
    "pruva": "Pruva Restaurant",
    "filika": "Filika Restaurant",
    "italian": "Italian Restaurant"
}

@api_router.get("/guest/reservations")
async def get_reservations(date: str = None, user: dict = Depends(get_current_user)):
    query = {}
    if date:
        query["date"] = date
    
    reservations = await db.guest_reservations.find(query, {"_id": 0}).sort([("date", 1), ("time", 1)]).to_list(1000)
    return reservations

@api_router.post("/guest/reservations")
async def create_reservation(data: ReservationCreate, background_tasks: BackgroundTasks, user: dict = Depends(get_current_user)):
    reservation_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": reservation_id,
        **data.model_dump(),
        "whatsapp_sent": False,
        "created_at": now,
    }
    await db.guest_reservations.insert_one(doc)
    
    # Send WhatsApp confirmation if phone provided
    if data.phone:
        restaurant_name = RESTAURANT_NAMES.get(data.restaurant, data.restaurant)
        reservation_message = f"""🍽️ {HOTEL_NAME} - Rezervasyon Onayı

Sayın {data.guest_name},

{restaurant_name}'ta rezervasyonunuz onaylanmıştır!

📅 Tarih: {data.date}
🕐 Saat: {data.time}
👥 Kişi Sayısı: {data.guests_count}
🏠 Oda: {data.room_number}

Sizi ağırlamaktan mutluluk duyacağız.
Afiyet olsun! 🍷

{HOTEL_NAME}"""
        
        async def send_reservation_confirmation():
            result = await send_whatsapp_message(data.phone, reservation_message)
            if result.get("status") == "sent":
                await db.guest_reservations.update_one(
                    {"id": reservation_id},
                    {"$set": {"whatsapp_sent": True}}
                )
        
        background_tasks.add_task(send_reservation_confirmation)
    
    doc.pop("_id", None)
    return doc

@api_router.put("/guest/reservations/{reservation_id}")
async def update_reservation(reservation_id: str, data: dict, user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in data.items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.guest_reservations.find_one_and_update(
        {"id": reservation_id},
        {"$set": update_data},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Reservation not found")
    result.pop("_id", None)
    return result

@api_router.delete("/guest/reservations/{reservation_id}")
async def delete_reservation(reservation_id: str, user: dict = Depends(get_current_user)):
    result = await db.guest_reservations.delete_one({"id": reservation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return {"message": "Deleted"}

# ===================== GUEST REVIEWS =====================

class ReviewCreate(BaseModel):
    platform: str
    guest_name: Optional[str] = None
    rating: int = 5
    title: Optional[str] = None
    content: str
    date: str
    response: Optional[str] = None
    url: Optional[str] = None

@api_router.get("/guest/reviews")
async def get_reviews(platform: str = None, user: dict = Depends(get_current_user)):
    query = {}
    if platform:
        query["platform"] = platform
    
    reviews = await db.guest_reviews.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
    
    # Calculate stats
    total = len(reviews)
    ratings = [r.get("rating", 0) for r in reviews]
    average = sum(ratings) / len(ratings) if ratings else 0
    positive = sum(1 for r in ratings if r >= 4)
    negative = sum(1 for r in ratings if r <= 2)
    
    return {
        "reviews": reviews,
        "stats": {
            "total": total,
            "average": average,
            "positive": positive,
            "negative": negative,
        }
    }

@api_router.post("/guest/reviews")
async def create_review(data: ReviewCreate, user: dict = Depends(get_current_user)):
    review_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": review_id,
        **data.model_dump(),
        "created_at": now,
    }
    await db.guest_reviews.insert_one(doc)
    doc.pop("_id", None)
    return doc

# ===================== GOOGLE REVIEWS API =====================

@api_router.get("/guest/reviews/fetch-google")
async def fetch_google_reviews(user: dict = Depends(get_current_user)):
    """Fetch reviews from Google Places API"""
    if not GOOGLE_PLACES_API_KEY:
        raise HTTPException(status_code=400, detail="Google API key not configured")
    
    try:
        # First, search for the place to get Place ID
        async with httpx.AsyncClient() as client:
            # Search for Grand Kaptan Hotel
            search_url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
            search_params = {
                "query": "Grand Kaptan Hotel Alanya",
                "key": GOOGLE_PLACES_API_KEY
            }
            
            search_response = await client.get(search_url, params=search_params)
            search_data = search_response.json()
            
            if search_data.get("status") != "OK" or not search_data.get("results"):
                raise HTTPException(status_code=404, detail="Hotel not found on Google")
            
            place_id = search_data["results"][0]["place_id"]
            
            # Get place details with reviews
            details_url = "https://maps.googleapis.com/maps/api/place/details/json"
            details_params = {
                "place_id": place_id,
                "fields": "name,rating,user_ratings_total,reviews",
                "key": GOOGLE_PLACES_API_KEY,
                "language": "tr"
            }
            
            details_response = await client.get(details_url, params=details_params)
            details_data = details_response.json()
            
            if details_data.get("status") != "OK":
                raise HTTPException(status_code=500, detail=f"Google API error: {details_data.get('status')}")
            
            result = details_data.get("result", {})
            google_reviews = result.get("reviews", [])
            
            # Save reviews to database
            saved_count = 0
            for review in google_reviews:
                review_id = f"google_{review.get('time', '')}"
                
                # Check if review already exists
                existing = await db.guest_reviews.find_one({"external_id": review_id})
                if not existing:
                    doc = {
                        "id": str(uuid.uuid4()),
                        "external_id": review_id,
                        "platform": "google",
                        "guest_name": review.get("author_name", "Anonim"),
                        "rating": review.get("rating", 5),
                        "title": "",
                        "content": review.get("text", ""),
                        "date": datetime.fromtimestamp(review.get("time", 0)).strftime("%Y-%m-%d"),
                        "relative_time": review.get("relative_time_description", ""),
                        "profile_photo": review.get("profile_photo_url", ""),
                        "response": "",
                        "url": "",
                        "created_at": datetime.now(timezone.utc).isoformat(),
                    }
                    await db.guest_reviews.insert_one(doc)
                    saved_count += 1
            
            return {
                "message": f"Google yorumları çekildi. {saved_count} yeni yorum eklendi.",
                "hotel_name": result.get("name", ""),
                "rating": result.get("rating", 0),
                "total_reviews": result.get("user_ratings_total", 0),
                "fetched_reviews": len(google_reviews),
                "new_reviews": saved_count
            }
            
    except httpx.RequestError as e:
        logger.error(f"Google API request error: {e}")
        raise HTTPException(status_code=500, detail=f"Google API request failed: {str(e)}")
    except Exception as e:
        logger.error(f"Error fetching Google reviews: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ===================== RESTAURANT MENU MANAGEMENT =====================

class MenuItemCreate(BaseModel):
    restaurant_id: str
    name: str
    description: Optional[str] = None
    price: float = 0
    category: Literal["starter", "main", "dessert", "drink"] = "main"
    image_url: Optional[str] = None

@api_router.get("/restaurants")
async def get_restaurants(user: dict = Depends(get_current_user)):
    """Get all restaurants with their menu items"""
    restaurants = [
        {"id": "pruva", "name": "Pruva Restaurant", "description": "Deniz manzaralı ana restoran"},
        {"id": "filika", "name": "Filika Restaurant", "description": "Akdeniz mutfağı"},
        {"id": "italian", "name": "Italian Restaurant", "description": "İtalyan mutfağı"},
    ]
    
    # Get menu items for each restaurant
    for restaurant in restaurants:
        items = await db.menu_items.find({"restaurant_id": restaurant["id"]}, {"_id": 0}).to_list(100)
        restaurant["menu_items"] = items
        restaurant["item_count"] = len(items)
    
    return restaurants

@api_router.get("/restaurants/{restaurant_id}/menu")
async def get_restaurant_menu(restaurant_id: str, user: dict = Depends(get_current_user)):
    """Get menu items for a specific restaurant"""
    items = await db.menu_items.find({"restaurant_id": restaurant_id}, {"_id": 0}).sort("category", 1).to_list(200)
    return items

@api_router.post("/restaurants/{restaurant_id}/menu")
async def add_menu_item(restaurant_id: str, data: MenuItemCreate, user: dict = Depends(get_current_user)):
    """Add a new menu item"""
    item_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    doc = {
        "id": item_id,
        "restaurant_id": restaurant_id,
        "name": data.name,
        "description": data.description,
        "price": data.price,
        "category": data.category,
        "image_url": data.image_url,
        "created_at": now,
    }
    await db.menu_items.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.put("/restaurants/menu/{item_id}")
async def update_menu_item(item_id: str, data: dict, user: dict = Depends(get_current_user)):
    """Update a menu item"""
    update_data = {k: v for k, v in data.items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.menu_items.find_one_and_update(
        {"id": item_id},
        {"$set": update_data},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    result.pop("_id", None)
    return result

@api_router.delete("/restaurants/menu/{item_id}")
async def delete_menu_item(item_id: str, user: dict = Depends(get_current_user)):
    """Delete a menu item"""
    result = await db.menu_items.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return {"message": "Deleted"}

@api_router.post("/restaurants/menu/{item_id}/upload-image")
async def upload_menu_image(item_id: str, file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    """Upload image for a menu item"""
    # Read and encode image as base64
    contents = await file.read()
    base64_image = base64.b64encode(contents).decode('utf-8')
    image_data_url = f"data:{file.content_type};base64,{base64_image}"
    
    result = await db.menu_items.find_one_and_update(
        {"id": item_id},
        {"$set": {"image_url": image_data_url, "updated_at": datetime.now(timezone.utc).isoformat()}},
        return_document=True
    )
    if not result:
        raise HTTPException(status_code=404, detail="Menu item not found")
    result.pop("_id", None)
    return result

# ===================== APP SETUP =====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
