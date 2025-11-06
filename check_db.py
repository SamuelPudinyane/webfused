import sqlite3
import sys
import os

# Add current directory to path to import models
sys.path.append('.')

try:
    # Connect to the database
    conn = sqlite3.connect('instance/coaching_admin.db')
    cursor = conn.cursor()
    
    # Check tables
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = cursor.fetchall()
    print("=== DATABASE TABLES ===")
    for table in tables:
        print(f"- {table[0]}")
    
    print("\n=== ADMINS TABLE ===")
    cursor.execute("SELECT id, username, email, first_name, last_name, is_active, is_super_admin, created_at FROM admins")
    admins = cursor.fetchall()
    
    if admins:
        print("Admin users found:")
        for admin in admins:
            print(f"ID: {admin[0]}")
            print(f"Username: {admin[1]}")
            print(f"Email: {admin[2]}")
            print(f"Name: {admin[3]} {admin[4]}")
            print(f"Active: {admin[5]}")
            print(f"Super Admin: {admin[6]}")
            print(f"Created: {admin[7]}")
            print("-" * 30)
    else:
        print("No admin users found!")
        
    # Check if default admin was created
    cursor.execute("SELECT COUNT(*) FROM admins WHERE username='admin'")
    admin_count = cursor.fetchone()[0]
    print(f"\nDefault 'admin' user exists: {'Yes' if admin_count > 0 else 'No'}")
    
    # Check CSV uploads table
    print("\n=== CSV UPLOADS TABLE ===")
    cursor.execute("SELECT COUNT(*) FROM csv_uploads")
    upload_count = cursor.fetchone()[0]
    print(f"Total CSV uploads: {upload_count}")
    
    # Check system settings
    print("\n=== SYSTEM SETTINGS ===")
    cursor.execute("SELECT key, value FROM system_settings")
    settings = cursor.fetchall()
    for key, value in settings:
        print(f"{key}: {value}")
    
    conn.close()
    print("\n✅ Database inspection complete!")
    
except Exception as e:
    print(f"❌ Error: {e}")