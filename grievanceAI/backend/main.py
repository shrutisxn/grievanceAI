from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import Optional
import shutil, os, random, string
from datetime import datetime

import models, database, ai_service
from database import engine

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="GovAssist AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


def generate_tracking_id():
    return "GRV-" + "".join(random.choices(string.digits, k=5))


# ── AUTH ──────────────────────────────────────────────────────────

@app.post("/api/auth/login")
def login(
    email: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(database.get_db),
):
    user = (
        db.query(models.User)
        .filter(models.User.email == email, models.User.password == password)
        .first()
    )
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "department_id": user.department_id,
        "department_name": user.department.name if user.department else None,
    }


@app.get("/api/health")
def health():
    return {"status": "ok"}


# ── USERS ─────────────────────────────────────────────────────────

@app.post("/api/users")
def create_user(
    name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form(...),
    department_id: Optional[int] = Form(None),
    db: Session = Depends(database.get_db),
):
    if db.query(models.User).filter(models.User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    user = models.User(
        name=name,
        email=email,
        password=password,
        role=role,
        department_id=department_id or None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "department_id": user.department_id,
    }


@app.get("/api/users")
def get_users(db: Session = Depends(database.get_db)):
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "department_id": u.department_id,
            "department_name": u.department.name if u.department else None,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in db.query(models.User).order_by(models.User.created_at.desc()).all()
    ]


@app.delete("/api/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}

@app.post("/api/users/reset-password")
def reset_password(email: str = Form(...), new_password: str = Form(...), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    user.password = new_password
    db.commit()
    return {"message": "Password reset successful"}


# ── DEPARTMENTS ───────────────────────────────────────────────────

@app.post("/api/departments")
def create_department(
    name: str = Form(...),
    assigned_officer: Optional[str] = Form(None),
    db: Session = Depends(database.get_db),
):
    if db.query(models.Department).filter(models.Department.name == name).first():
        raise HTTPException(status_code=400, detail="Department already exists")
    dept = models.Department(name=name, assigned_officer=assigned_officer)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return {"id": dept.id, "name": dept.name, "assigned_officer": dept.assigned_officer}


@app.get("/api/departments")
def get_departments(db: Session = Depends(database.get_db)):
    return [
        {
            "id": d.id,
            "name": d.name,
            "assigned_officer": d.assigned_officer,
            "complaint_count": len(d.complaints),
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in db.query(models.Department).all()
    ]


@app.delete("/api/departments/{dept_id}")
def delete_department(dept_id: int, db: Session = Depends(database.get_db)):
    dept = db.query(models.Department).filter(models.Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    db.delete(dept)
    db.commit()
    return {"message": "Department deleted"}


# ── COMPLAINTS ────────────────────────────────────────────────────

@app.post("/api/complaints")
async def submit_complaint(
    description: str = Form(...),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    location_address: Optional[str] = Form(None),
    user_id: Optional[int] = Form(None),
    image: Optional[UploadFile] = File(None),
    video: Optional[UploadFile] = File(None),
    audio: Optional[UploadFile] = File(None),
    db: Session = Depends(database.get_db),
):
    image_path = None
    video_path = None
    audio_path = None

    if image and image.filename:
        ts = datetime.now().strftime("%Y%m%d%H%M%S")
        fname = f"img_{ts}_{image.filename}"
        image_path = os.path.join(UPLOAD_DIR, fname)
        with open(image_path, "wb") as buf:
            shutil.copyfileobj(image.file, buf)

    if video and video.filename:
        ts = datetime.now().strftime("%Y%m%d%H%M%S")
        fname = f"vid_{ts}_{video.filename}"
        video_path = os.path.join(UPLOAD_DIR, fname)
        with open(video_path, "wb") as buf:
            shutil.copyfileobj(video.file, buf)

    if audio and audio.filename:
        ts = datetime.now().strftime("%Y%m%d%H%M%S")
        fname = f"aud_{ts}_{audio.filename}"
        audio_path = os.path.join(UPLOAD_DIR, fname)
        with open(audio_path, "wb") as buf:
            shutil.copyfileobj(audio.file, buf)

    # 1. AI Analysis First (to understand intent & multilingual content)
    valid_departments = [{"name": d.name, "officer": d.assigned_officer} for d in db.query(models.Department).all()]
    analysis = ai_service.analyze_complaint(description, image_path, video_path, audio_path, valid_departments)
    
    # Check for FAKE complaint
    if analysis.get("is_fake"):
        return {
            "message": "Fake complaint detected. Please ensure your text matches your uploaded image.",
            "is_fake": True,
            "analysis": analysis
        }
        
    # Check for INCOMPLETE complaint (Follow-up needed)
    if analysis.get("follow_up"):
        return {
            "message": "Additional information required.",
            "follow_up": analysis.get("follow_up"),
            "analysis": analysis
        }

    new_intent = analysis.get("semantic_intent", "").lower().strip()

    # 2. Advanced Semantic Duplicate Check
    # Check if this user already has a complaint with the SAME INTENT or SAME DESCRIPTION
    user_complaints = db.query(models.Complaint).filter(models.Complaint.user_id == user_id).all()
    for c in user_complaints:
        # Check direct description (normalized)
        if c.description.lower().replace(" ","") == description.lower().replace(" ",""):
            return { "message": "This complaint has already been registered.", "tracking_id": c.tracking_id, "analysis": analysis }
        
        # Check semantic intent
        if new_intent and c.semantic_intent and c.semantic_intent.lower().strip() == new_intent:
            return { "message": "This complaint has already been registered.", "tracking_id": c.tracking_id, "analysis": analysis }

    # 3. Proceed with Registration
    est_map = {"Critical": "1 Day", "High": "3 Days", "Medium": "7 Days", "Low": "14 Days"}
    est_res = est_map.get(analysis.get("priority"), "7 Days")

    # Match department from DB
    dept_name = analysis.get("department", "")
    dept = db.query(models.Department).filter(
        models.Department.name.ilike(f"%{dept_name}%")
    ).first()
    if not dept:
        for d in db.query(models.Department).all():
            if any(w in d.name.lower() for w in dept_name.lower().split()):
                dept = d
                break

    # Unique tracking ID
    tracking_id = generate_tracking_id()
    while db.query(models.Complaint).filter(models.Complaint.tracking_id == tracking_id).first():
        tracking_id = generate_tracking_id()

    complaint = models.Complaint(
        tracking_id=tracking_id,
        description=description,
        image_url=image_path,
        video_url=video_path,
        audio_url=audio_path,
        latitude=latitude,
        longitude=longitude,
        location_address=location_address,
        priority=analysis.get("priority"),
        urgency=analysis.get("urgency"),
        department_name=analysis.get("department"),
        is_fake=analysis.get("is_fake", False),
        ai_reasoning=analysis.get("reasoning"),
        assigned_officer=analysis.get("assigned_officer"),
        ai_confidence=analysis.get("confidence"),
        estimated_resolution=est_res,
        semantic_intent=analysis.get("semantic_intent"),
        user_id=user_id,
        department_id=dept.id if dept else None,
        status="Submitted",
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    return {
        "message": "Complaint submitted successfully",
        "tracking_id": tracking_id,
        "complaint_id": complaint.id,
        "analysis": analysis,
        "estimated_resolution": est_res
    }


@app.get("/api/complaints")
def get_complaints(
    role: str = Query("admin"),
    department_id: Optional[int] = Query(None),
    user_id: Optional[int] = Query(None),
    db: Session = Depends(database.get_db),
):
    q = db.query(models.Complaint)
    if role == "department" and department_id:
        q = q.filter(models.Complaint.department_id == department_id)
    elif role == "citizen" and user_id:
        q = q.filter(models.Complaint.user_id == user_id)

    return [
        {
            "id": c.id,
            "tracking_id": c.tracking_id,
            "description": c.description,
            "priority": c.priority,
            "urgency": c.urgency,
            "department_name": c.department_name,
            "department_id": c.department_id,
            "is_fake": c.is_fake,
            "ai_reasoning": c.ai_reasoning,
            "assigned_officer": c.assigned_officer,
            "ai_confidence": c.ai_confidence,
            "estimated_resolution": c.estimated_resolution,
            "status": c.status,
            "image_url": c.image_url,
            "video_url": c.video_url,
            "audio_url": c.audio_url,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "location_address": c.location_address,
            "user_id": c.user_id,
            "user_name": c.user.name if c.user else "Anonymous",
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in q.order_by(models.Complaint.created_at.desc()).all()
    ]


@app.get("/api/complaints/track/{tracking_id}")
def track_complaint(tracking_id: str, db: Session = Depends(database.get_db)):
    c = db.query(models.Complaint).filter(models.Complaint.tracking_id == tracking_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return {
        "tracking_id": c.tracking_id,
        "description": c.description,
        "priority": c.priority,
        "urgency": c.urgency,
        "department_name": c.department_name,
        "assigned_officer": c.assigned_officer,
        "status": c.status,
        "is_fake": c.is_fake,
        "ai_reasoning": c.ai_reasoning,
        "ai_confidence": c.ai_confidence,
        "estimated_resolution": c.estimated_resolution,
        "latitude": c.latitude,
        "longitude": c.longitude,
        "location_address": c.location_address,
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "updated_at": c.updated_at.isoformat() if c.updated_at else None,
    }


@app.patch("/api/complaints/{complaint_id}/status")
def update_status(
    complaint_id: int,
    status: str = Form(...),
    db: Session = Depends(database.get_db),
):
    c = db.query(models.Complaint).filter(models.Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    c.status = status
    db.commit()
    return {"message": "Status updated", "status": status}


# ── STATS ─────────────────────────────────────────────────────────

@app.get("/api/stats")
def get_stats(db: Session = Depends(database.get_db)):
    return {
        "total": db.query(models.Complaint).count(),
        "pending": db.query(models.Complaint).filter(models.Complaint.status == "Submitted").count(),
        "in_review": db.query(models.Complaint).filter(models.Complaint.status == "In Review").count(),
        "resolved": db.query(models.Complaint).filter(models.Complaint.status == "Resolved").count(),
        "critical": db.query(models.Complaint).filter(models.Complaint.priority == "Critical").count(),
        "departments": db.query(models.Department).count(),
        "users": db.query(models.User).count(),
    }
