import sqlite3
from werkzeug.security import check_password_hash

try:
    # Connect to the database
    conn = sqlite3.connect('instance/coaching_admin.db')
    cursor = conn.cursor()
    
    # Get the admin user
    cursor.execute("SELECT username, password_hash FROM admins WHERE username='admin'")
    result = cursor.fetchone()
    
    if result:
        username, password_hash = result
        print(f"Username: {username}")
        print(f"Password hash exists: {'Yes' if password_hash else 'No'}")
        print(f"Hash length: {len(password_hash) if password_hash else 0}")
        
        # Test the password
        test_password = "admin123"
        is_valid = check_password_hash(password_hash, test_password)
        
        print(f"\nTesting password '{test_password}': {'✅ VALID' if is_valid else '❌ INVALID'}")
        
        if not is_valid:
            print("\n🔧 Let's try to fix this...")
            from werkzeug.security import generate_password_hash
            
            # Generate new hash
            new_hash = generate_password_hash("admin123")
            
            # Update the database
            cursor.execute("UPDATE admins SET password_hash = ? WHERE username = 'admin'", (new_hash,))
            conn.commit()
            
            print("✅ Password hash updated!")
            
            # Test again
            is_valid_now = check_password_hash(new_hash, "admin123")
            print(f"Testing again: {'✅ VALID' if is_valid_now else '❌ STILL INVALID'}")
            
    else:
        print("❌ Admin user not found!")
    
    conn.close()
    
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()