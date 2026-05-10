import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

DB_PASS = "4445"
DB_USER = "postgres"
DB_HOST = "localhost"

# 1. Connect to lps_raj and drop the table
try:
    conn_lps = psycopg2.connect(dbname="lps_raj", user=DB_USER, password=DB_PASS, host=DB_HOST)
    conn_lps.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur_lps = conn_lps.cursor()
    print("Connected to lps_raj. Dropping complaints table...")
    cur_lps.execute("DROP TABLE IF EXISTS complaints CASCADE;")
    cur_lps.close()
    conn_lps.close()
    print("Dropped complaints table from lps_raj.")
except Exception as e:
    print(f"Error accessing lps_raj: {e}")

# 2. Connect to default postgres DB to create grevianceAI DB
try:
    conn_pg = psycopg2.connect(dbname="postgres", user=DB_USER, password=DB_PASS, host=DB_HOST)
    conn_pg.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur_pg = conn_pg.cursor()
    
    # Check if db exists
    cur_pg.execute("SELECT 1 FROM pg_catalog.pg_database WHERE datname = 'grevianceAI'")
    exists = cur_pg.fetchone()
    
    if not exists:
        print("Creating database grevianceAI...")
        cur_pg.execute('CREATE DATABASE "grevianceAI"')
        print("Database grevianceAI created successfully.")
    else:
        print("Database grevianceAI already exists.")
        
    cur_pg.close()
    conn_pg.close()
except Exception as e:
    print(f"Error creating database: {e}")
