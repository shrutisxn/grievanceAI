from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Float, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    assigned_officer = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", back_populates="department")
    complaints = relationship("Complaint", back_populates="department")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)  # Plain text for MVP
    role = Column(String, nullable=False)  # admin, department, citizen
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    department = relationship("Department", back_populates="users")
    complaints = relationship("Complaint", back_populates="user")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    tracking_id = Column(String, unique=True, nullable=False)  # GRV-XXXXX

    description = Column(Text, nullable=False)

    # Media
    image_url = Column(String, nullable=True)
    video_url = Column(String, nullable=True)
    audio_url = Column(String, nullable=True)

    # Location
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_address = Column(String, nullable=True)

    # AI-generated fields
    priority = Column(String, nullable=True)         # Low, Medium, High, Critical
    urgency = Column(String, nullable=True)          # URGENT, NORMAL, LOW
    department_name = Column(String, nullable=True)
    is_fake = Column(Boolean, default=False)
    ai_reasoning = Column(Text, nullable=True)
    assigned_officer = Column(String, nullable=True)
    ai_confidence = Column(Integer, nullable=True)
    estimated_resolution = Column(String, nullable=True)
    semantic_intent = Column(String, nullable=True)

    # Relations
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)

    # Status pipeline
    status = Column(String, default="Submitted")
    # Submitted -> In Review -> Assigned to Department -> Resolution Pending -> Resolved

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="complaints")
    department = relationship("Department", back_populates="complaints")
