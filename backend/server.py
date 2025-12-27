from fastapi import FastAPI, APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket
from datetime import datetime, timedelta
import os
import logging
from pathlib import Path
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
import uuid
import jwt
from passlib.context import CryptContext
import json
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
gridfs_bucket = AsyncIOMotorGridFSBucket(db)

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'default-secret-key')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== Models ====================

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str  # "worker" or "contractor"
    org_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ReportCreate(BaseModel):
    audio_base64: Optional[str] = None
    photos_base64: Optional[List[str]] = []
    gps_coords: Optional[Dict[str, float]] = None
    timestamp: Optional[str] = None

class ReportUpdate(BaseModel):
    job_title: Optional[str] = None
    summary: Optional[str] = None
    materials: Optional[str] = None
    location: Optional[str] = None

class Report(BaseModel):
    id: str
    user_id: str
    org_id: str
    audio_id: Optional[str] = None
    photos: List[str] = []
    transcript_raw: Optional[str] = None
    transcript_clean: Optional[str] = None
    report_json: Optional[Dict[str, Any]] = None
    gps_coords: Optional[Dict[str, float]] = None
    timestamp: str
    status: str  # "draft", "processing", "complete", "failed"
    created_at: str
    updated_at: str

# ==================== Auth Helpers ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=30)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm="HS256")

def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_access_token(token)
    user_id = payload.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"_id": user_id})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user

# ==================== Routes ====================

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create or get org
    org_id = str(uuid.uuid4())
    if user_data.role == "worker" and user_data.org_name:
        # Try to find existing org
        existing_org = await db.orgs.find_one({"name": user_data.org_name})
        if existing_org:
            org_id = existing_org["_id"]
        else:
            # Create new org
            org = {
                "_id": org_id,
                "name": user_data.org_name,
                "created_at": datetime.utcnow().isoformat()
            }
            await db.orgs.insert_one(org)
    elif user_data.role == "contractor":
        # Create new org for contractor
        org = {
            "_id": org_id,
            "name": user_data.org_name or f"{user_data.name}'s Organization",
            "created_at": datetime.utcnow().isoformat()
        }
        await db.orgs.insert_one(org)
    
    # Create user
    user_id = str(uuid.uuid4())
    user = {
        "_id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "org_id": org_id,
        "created_at": datetime.utcnow().isoformat()
    }
    await db.users.insert_one(user)
    
    # Create token
    token = create_access_token({"user_id": user_id})
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "role": user_data.role,
            "org_id": org_id
        }
    }

@api_router.post("/auth/login")
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user or not verify_password(user_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_access_token({"user_id": user["_id"]})
    
    return {
        "token": token,
        "user": {
            "id": user["_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "org_id": user["org_id"]
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["_id"],
        "email": current_user["email"],
        "name": current_user["name"],
        "role": current_user["role"],
        "org_id": current_user["org_id"]
    }

@api_router.post("/reports/create")
async def create_report(report_data: ReportCreate, current_user: dict = Depends(get_current_user)):
    report_id = str(uuid.uuid4())
    
    # Store audio in GridFS if provided
    audio_id = None
    if report_data.audio_base64:
        try:
            audio_bytes = base64.b64decode(report_data.audio_base64)
            audio_id = str(uuid.uuid4())
            await gridfs_bucket.upload_from_stream(
                audio_id,
                audio_bytes,
                metadata={"content_type": "audio/m4a", "report_id": report_id}
            )
        except Exception as e:
            logger.error(f"Error storing audio: {e}")
    
    # Store photos in GridFS
    photo_ids = []
    if report_data.photos_base64:
        for photo_base64 in report_data.photos_base64:
            try:
                photo_bytes = base64.b64decode(photo_base64)
                photo_id = str(uuid.uuid4())
                await gridfs_bucket.upload_from_stream(
                    photo_id,
                    photo_bytes,
                    metadata={"content_type": "image/jpeg", "report_id": report_id}
                )
                photo_ids.append(photo_id)
            except Exception as e:
                logger.error(f"Error storing photo: {e}")
    
    report = {
        "_id": report_id,
        "user_id": current_user["_id"],
        "org_id": current_user["org_id"],
        "audio_id": audio_id,
        "photos": photo_ids,
        "transcript_raw": None,
        "transcript_clean": None,
        "report_json": None,
        "gps_coords": report_data.gps_coords,
        "timestamp": report_data.timestamp or datetime.utcnow().isoformat(),
        "status": "draft",
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat()
    }
    
    await db.reports.insert_one(report)
    
    return {"report_id": report_id, "status": "draft"}

@api_router.post("/reports/{report_id}/process")
async def process_report(report_id: str, current_user: dict = Depends(get_current_user)):
    # Get report
    report = await db.reports.find_one({"_id": report_id, "user_id": current_user["_id"]})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Update status to processing
    await db.reports.update_one(
        {"_id": report_id},
        {"$set": {"status": "processing", "updated_at": datetime.utcnow().isoformat()}}
    )
    
    try:
        # Get audio from GridFS
        if not report["audio_id"]:
            raise HTTPException(status_code=400, detail="No audio file found")
        
        audio_stream = await gridfs_bucket.open_download_stream(report["audio_id"])
        audio_bytes = await audio_stream.read()
        
        # Save temporarily for Whisper
        temp_audio_path = f"/tmp/{report_id}.m4a"
        with open(temp_audio_path, "wb") as f:
            f.write(audio_bytes)
        
        # Transcribe with Whisper
        logger.info(f"Starting transcription for report {report_id}")
        
        # Using OpenAI Whisper API
        from openai import OpenAI
        openai_client = OpenAI(api_key=EMERGENT_LLM_KEY)
        
        with open(temp_audio_path, "rb") as audio_file:
            transcription = openai_client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_file,
                language="hi"  # Hindi, can be auto-detected or changed
            )
        
        transcript_raw = transcription.text
        logger.info(f"Transcription complete: {transcript_raw[:100]}...")
        
        # Clean and structure with GPT
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=report_id,
            system_message="You are a helpful assistant that structures work reports from voice transcriptions. Extract key information and format it properly."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Extract structured information from this work report transcript:

{transcript_raw}

Provide the following in JSON format:
{{
  "job_title": "Brief title of the work done",
  "summary": "Detailed summary of work completed",
  "materials": "List of materials used",
  "location": "Work location mentioned",
  "issues": "Any problems or issues reported",
  "next_steps": "Recommended next actions"
}}

Respond ONLY with valid JSON, no other text."""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        # Parse JSON response
        try:
            # Extract JSON from response
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0].strip()
            
            report_json = json.loads(response_text)
        except Exception as e:
            logger.error(f"Error parsing JSON: {e}")
            report_json = {
                "job_title": "Work Report",
                "summary": transcript_raw,
                "materials": "N/A",
                "location": "N/A",
                "issues": "N/A",
                "next_steps": "N/A"
            }
        
        # Update report
        await db.reports.update_one(
            {"_id": report_id},
            {
                "$set": {
                    "transcript_raw": transcript_raw,
                    "transcript_clean": transcript_raw,
                    "report_json": report_json,
                    "status": "complete",
                    "updated_at": datetime.utcnow().isoformat()
                }
            }
        )
        
        # Clean up temp file
        os.remove(temp_audio_path)
        
        return {"status": "complete", "report": report_json}
    
    except Exception as e:
        logger.error(f"Error processing report: {e}")
        await db.reports.update_one(
            {"_id": report_id},
            {"$set": {"status": "failed", "updated_at": datetime.utcnow().isoformat()}}
        )
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@api_router.get("/reports")
async def get_reports(current_user: dict = Depends(get_current_user)):
    # Worker sees only their reports, contractor sees all org reports
    if current_user["role"] == "worker":
        query = {"user_id": current_user["_id"]}
    else:
        query = {"org_id": current_user["org_id"]}
    
    reports = await db.reports.find(query).sort("created_at", -1).to_list(1000)
    
    # Get user names for contractor view
    result = []
    for report in reports:
        report_data = {
            "id": report["_id"],
            "user_id": report["user_id"],
            "status": report["status"],
            "report_json": report.get("report_json"),
            "gps_coords": report.get("gps_coords"),
            "timestamp": report["timestamp"],
            "created_at": report["created_at"],
            "has_audio": report.get("audio_id") is not None,
            "photos_count": len(report.get("photos", []))
        }
        
        # Add user name for contractor
        if current_user["role"] == "contractor":
            user = await db.users.find_one({"_id": report["user_id"]})
            report_data["worker_name"] = user["name"] if user else "Unknown"
        
        result.append(report_data)
    
    return {"reports": result}

@api_router.get("/reports/{report_id}")
async def get_report(report_id: str, current_user: dict = Depends(get_current_user)):
    report = await db.reports.find_one({"_id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check access
    if current_user["role"] == "worker" and report["user_id"] != current_user["_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    elif current_user["role"] == "contractor" and report["org_id"] != current_user["org_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get photos as base64
    photos_base64 = []
    for photo_id in report.get("photos", []):
        try:
            photo_stream = await gridfs_bucket.open_download_stream(photo_id)
            photo_bytes = await photo_stream.read()
            photos_base64.append(base64.b64encode(photo_bytes).decode())
        except Exception as e:
            logger.error(f"Error loading photo: {e}")
    
    return {
        "id": report["_id"],
        "user_id": report["user_id"],
        "status": report["status"],
        "report_json": report.get("report_json"),
        "transcript_raw": report.get("transcript_raw"),
        "gps_coords": report.get("gps_coords"),
        "timestamp": report["timestamp"],
        "photos": photos_base64,
        "created_at": report["created_at"]
    }

@api_router.put("/reports/{report_id}")
async def update_report(report_id: str, update_data: ReportUpdate, current_user: dict = Depends(get_current_user)):
    report = await db.reports.find_one({"_id": report_id, "user_id": current_user["_id"]})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Update report_json fields
    report_json = report.get("report_json", {})
    if update_data.job_title:
        report_json["job_title"] = update_data.job_title
    if update_data.summary:
        report_json["summary"] = update_data.summary
    if update_data.materials:
        report_json["materials"] = update_data.materials
    if update_data.location:
        report_json["location"] = update_data.location
    
    await db.reports.update_one(
        {"_id": report_id},
        {
            "$set": {
                "report_json": report_json,
                "updated_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    return {"status": "updated", "report": report_json}

@api_router.get("/reports/{report_id}/share")
async def get_share_info(report_id: str, current_user: dict = Depends(get_current_user)):
    report = await db.reports.find_one({"_id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check access
    if current_user["role"] == "worker" and report["user_id"] != current_user["_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    elif current_user["role"] == "contractor" and report["org_id"] != current_user["org_id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    report_json = report.get("report_json", {})
    
    # Generate WhatsApp message
    message = f"""*Work Report*

*Job:* {report_json.get('job_title', 'N/A')}

*Summary:* {report_json.get('summary', 'N/A')}

*Materials:* {report_json.get('materials', 'N/A')}

*Location:* {report_json.get('location', 'N/A')}

*Date:* {report['timestamp']}"""
    
    import urllib.parse
    encoded_message = urllib.parse.quote(message)
    whatsapp_url = f"whatsapp://send?text={encoded_message}"
    
    return {
        "whatsapp_url": whatsapp_url,
        "message": message,
        "report": report_json
    }

@api_router.get("/")
async def root():
    return {"message": "Voice Report API", "status": "running"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()