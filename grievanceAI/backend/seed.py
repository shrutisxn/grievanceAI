"""
Run this ONCE to seed the database with initial data.
Usage: python seed.py
"""
# -*- coding: utf-8 -*-
from database import SessionLocal, engine
import models

models.Base.metadata.create_all(bind=engine)
db = SessionLocal()

print("[*] Seeding database...")

# DEPARTMENTS
default_departments = [
    {"name": "Water Supply",    "assigned_officer": "Water Supply Officer"},
    {"name": "Electricity",     "assigned_officer": "Electrical Safety Officer"},
    {"name": "Public Works",    "assigned_officer": "Public Works Engineer"},
    {"name": "Sanitation",      "assigned_officer": "Sanitation Supervisor"},
    {"name": "Traffic",         "assigned_officer": "Traffic Control Officer"},
    {"name": "Health",          "assigned_officer": "Health Inspector"},
    {"name": "Fire Department", "assigned_officer": "Fire Safety Officer"},
    {"name": "Municipal",       "assigned_officer": "Municipal Commissioner"},
    {"name": "Education",       "assigned_officer": "Education Officer"},
]

for d in default_departments:
    if not db.query(models.Department).filter(models.Department.name == d["name"]).first():
        db.add(models.Department(**d))
        print(f"  [+] Department created: {d['name']}")
    else:
        print(f"  [=] Department exists:  {d['name']}")

db.commit()

# ADMIN USER
if not db.query(models.User).filter(models.User.email == "admin@govassist.in").first():
    db.add(models.User(
        name="System Admin",
        email="admin@govassist.in",
        password="admin123",
        role="admin",
    ))
    db.commit()
    print("\n  [+] Admin user created:")
    print("      Email   : admin@govassist.in")
    print("      Password: admin123")
else:
    print("\n  [=] Admin user exists")

# SAMPLE DEPT USERS
sample_dept_users = [
    {"name": "Water Dept Officer",  "email": "water@govassist.in",   "password": "water123",   "dept": "Water Supply"},
    {"name": "Fire Safety Officer", "email": "fire@govassist.in",    "password": "fire123",    "dept": "Fire Department"},
    {"name": "Traffic Officer",     "email": "traffic@govassist.in", "password": "traffic123", "dept": "Traffic"},
]

for u in sample_dept_users:
    dept = db.query(models.Department).filter(models.Department.name == u["dept"]).first()
    if dept and not db.query(models.User).filter(models.User.email == u["email"]).first():
        db.add(models.User(
            name=u["name"],
            email=u["email"],
            password=u["password"],
            role="department",
            department_id=dept.id,
        ))
        print(f"  [+] Dept user created: {u['email']} / {u['password']}")

db.commit()

# SAMPLE CITIZEN
if not db.query(models.User).filter(models.User.email == "citizen@example.com").first():
    db.add(models.User(
        name="Test Citizen",
        email="citizen@example.com",
        password="citizen123",
        role="citizen",
    ))
    db.commit()
    print("  [+] Citizen created: citizen@example.com / citizen123")

db.close()
print("\n[OK] Database seeded successfully!")
print("\nLogin Credentials:")
print("  Admin     : admin@govassist.in    / admin123")
print("  Water Dept: water@govassist.in    / water123")
print("  Fire Dept : fire@govassist.in     / fire123")
print("  Traffic   : traffic@govassist.in  / traffic123")
print("  Citizen   : citizen@example.com   / citizen123")
