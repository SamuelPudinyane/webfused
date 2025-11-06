from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from werkzeug.exceptions import RequestEntityTooLarge
import pandas as pd
import os
import uuid
from datetime import datetime
import json

# Import database models
from models import db, User, Admin, CSVUpload, CSVData, SystemSettings, initialize_database

app = Flask(__name__)
CORS(app)

# Configuration
app.config['SECRET_KEY'] = 'your-secret-key-change-in-production'  # Change in production!
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///coaching_admin.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

# Upload configuration
UPLOAD_FOLDER = 'uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
ALLOWED_EXTENSIONS = {'csv', 'txt'}

# Ensure upload directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialize database
db.init_app(app)

# Initialize database tables and default data
with app.app_context():
    initialize_database(app)

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def login_required(f):
    """Decorator to require admin login"""
    from functools import wraps
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'admin_id' not in session:
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated_function

@app.route('/home')
def home():
    # Pass session info to template
    user_logged_in = 'user_id' in session
    user_name = session.get('user_name', '')
    return render_template('index.html', user_logged_in=user_logged_in, user_name=user_name)

@app.route('/')
def login():
    # If user is already logged in, redirect to dashboard
    if 'user_id' in session:
        return redirect(url_for('user_dashboard'))
    return render_template('login.html')

# User Authentication Routes
@app.route('/api/register', methods=['POST'])
def register_user():
    """Handle user registration"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['firstName', 'lastName', 'email', 'password', 'confirmPassword']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'success': False, 'message': f'{field} is required'})
        
        # Check password match
        if data['password'] != data['confirmPassword']:
            return jsonify({'success': False, 'message': 'Passwords do not match'})
        
        # Check password strength
        if len(data['password']) < 8:
            return jsonify({'success': False, 'message': 'Password must be at least 8 characters long'})
        
        # Check if email already exists
        existing_user = User.query.filter_by(email=data['email']).first()
        if existing_user:
            return jsonify({'success': False, 'message': 'Email address is already registered'})
        
        # Create new user
        new_user = User(
            first_name=data['firstName'],
            last_name=data['lastName'],
            email=data['email'],
            password=data['password'],
            phone=data.get('phone', '')
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'Account created successfully! Please log in.',
            'user_id': new_user.id
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Registration failed: {str(e)}'})

@app.route('/api/login', methods=['POST'])
def login_user():
    """Handle user login"""
    try:
        data = request.get_json()
        
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            return jsonify({'success': False, 'message': 'Email and password are required'})
        
        # Find user by email
        user = User.query.filter_by(email=email).first()
        
        if user and user.check_password(password) and user.is_active:
            # Set user session
            session['user_id'] = user.id
            session['user_email'] = user.email
            session['user_name'] = user.full_name
            user.update_last_login()
            
            return jsonify({
                'success': True, 
                'message': f'Welcome back, {user.first_name}!',
                'redirect': url_for('user_dashboard')
            })
        else:
            return jsonify({'success': False, 'message': 'Invalid email or password'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': f'Login failed: {str(e)}'})

@app.route('/dashboard')
def user_dashboard():
    """User dashboard after login"""
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    user = User.query.get(session['user_id'])
    if not user:
        session.clear()
        return redirect(url_for('login'))
    
    return render_template('user_dashboard.html', user=user)

@app.route('/logout')
def logout_user():
    """User logout"""
    user_name = session.get('user_name', 'User')
    session.clear()
    flash(f'Goodbye {user_name}! You have been logged out successfully.', 'info')
    return redirect(url_for('login'))

@app.route('/api/logout', methods=['POST'])
def api_logout_user():
    """API endpoint for user logout"""
    try:
        user_name = session.get('user_name', 'User')
        session.clear()
        return jsonify({
            'success': True,
            'message': f'Goodbye {user_name}! You have been logged out successfully.',
            'redirect': url_for('login')
        })
    except Exception as e:
        return jsonify({'success': False, 'message': f'Logout failed: {str(e)}'})

@app.route('/api/login-status')
def check_login_status():
    """Check if user is logged in"""
    if 'user_id' in session:
        return jsonify({
            'logged_in': True,
            'user_id': session['user_id'],
            'user_name': session.get('user_name', ''),
            'user_email': session.get('user_email', '')
        })
    else:
        return jsonify({'logged_in': False})

# Admin Routes
@app.route('/admin')
@login_required
def admin_dashboard():
    """Admin dashboard with CSV management"""
    # Get recent uploads
    recent_uploads = CSVUpload.query.order_by(CSVUpload.upload_date.desc()).limit(10).all()
    
    # Get statistics
    stats = {
        'total_uploads': CSVUpload.query.count(),
        'total_rows': db.session.query(db.func.sum(CSVUpload.row_count)).scalar() or 0,
        'processed_files': CSVUpload.query.filter_by(processed=True).count(),
        'pending_files': CSVUpload.query.filter_by(processed=False).count()
    }
    
    return render_template('admin/dashboard.html', 
                         recent_uploads=recent_uploads, 
                         stats=stats)

@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    """Admin login page"""
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        if not username or not password:
            flash('Please enter both username and password', 'error')
            return render_template('admin/login.html')
        
        # Check admin credentials
        admin = Admin.query.filter_by(username=username).first()
        
        if admin and admin.check_password(password) and admin.is_active:
            session['admin_id'] = admin.id
            session['admin_username'] = admin.username
            session['admin_name'] = admin.full_name
            admin.update_last_login()
            flash(f'Welcome back, {admin.full_name}!', 'success')
            return redirect(url_for('admin_dashboard'))
        else:
            flash('Invalid username or password', 'error')
    
    return render_template('admin/login.html')

@app.route('/admin/logout')
@login_required
def admin_logout():
    """Admin logout"""
    admin_name = session.get('admin_name', 'Admin')
    session.clear()
    flash(f'Goodbye {admin_name}! You have been logged out successfully.', 'info')
    return redirect(url_for('admin_login'))

@app.route('/admin/upload', methods=['POST'])
@login_required
def upload_csv():
    """Handle CSV file upload"""
    try:
        if 'csvFile' not in request.files:
            return jsonify({'success': False, 'message': 'No file selected'})
        
        file = request.files['csvFile']
        if file.filename == '':
            return jsonify({'success': False, 'message': 'No file selected'})
        
        if not allowed_file(file.filename):
            return jsonify({'success': False, 'message': 'Invalid file type. Only CSV files are allowed.'})
        
        # Generate unique filename
        original_filename = secure_filename(file.filename)
        file_extension = original_filename.rsplit('.', 1)[1].lower()
        unique_filename = f"{uuid.uuid4().hex}.{file_extension}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        
        # Save file
        file.save(file_path)
        file_size = os.path.getsize(file_path)
        
        # Create database record
        csv_upload = CSVUpload(
            filename=unique_filename,
            original_filename=original_filename,
            file_size=file_size,
            file_path=file_path,
            admin_id=session['admin_id']
        )
        
        db.session.add(csv_upload)
        db.session.commit()
        
        # Process CSV file
        try:
            process_csv_file(csv_upload)
            return jsonify({
                'success': True, 
                'message': 'File uploaded and processed successfully!',
                'upload_id': csv_upload.id
            })
        except Exception as e:
            csv_upload.mark_as_error(str(e))
            return jsonify({
                'success': False, 
                'message': f'File uploaded but processing failed: {str(e)}'
            })
            
    except RequestEntityTooLarge:
        return jsonify({'success': False, 'message': 'File too large. Maximum size is 50MB.'})
    except Exception as e:
        return jsonify({'success': False, 'message': f'Upload failed: {str(e)}'})

@app.route('/admin/uploads')
@login_required
def admin_uploads():
    """View all CSV uploads"""
    page = request.args.get('page', 1, type=int)
    per_page = 20
    
    uploads = CSVUpload.query.order_by(CSVUpload.upload_date.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    
    return render_template('admin/uploads.html', uploads=uploads)

@app.route('/admin/upload/<int:upload_id>')
@login_required
def view_upload(upload_id):
    """View specific CSV upload details"""
    upload = CSVUpload.query.get_or_404(upload_id)
    
    # Get sample data (first 100 rows)
    sample_data = CSVData.query.filter_by(csv_upload_id=upload_id).limit(100).all()
    
    return render_template('admin/view_upload.html', upload=upload, sample_data=sample_data)

@app.route('/admin/upload/<int:upload_id>/delete', methods=['POST'])
@login_required
def delete_upload(upload_id):
    """Delete CSV upload and associated data"""
    upload = CSVUpload.query.get_or_404(upload_id)
    
    try:
        # Delete file from filesystem
        if os.path.exists(upload.file_path):
            os.remove(upload.file_path)
        
        # Delete from database (cascade will handle CSVData)
        db.session.delete(upload)
        db.session.commit()
        
        flash('Upload deleted successfully', 'success')
    except Exception as e:
        flash(f'Error deleting upload: {str(e)}', 'error')
    
    return redirect(url_for('admin_uploads'))

@app.route('/admin/upload/<int:upload_id>/download')
@login_required
def download_upload(upload_id):
    """Download original CSV file"""
    upload = CSVUpload.query.get_or_404(upload_id)
    
    if os.path.exists(upload.file_path):
        return send_file(upload.file_path, 
                        as_attachment=True, 
                        download_name=upload.original_filename)
    else:
        flash('File not found', 'error')
        return redirect(url_for('view_upload', upload_id=upload_id))

def process_csv_file(csv_upload):
    """Process uploaded CSV file and store data"""
    try:
        # Read CSV file
        df = pd.read_csv(csv_upload.file_path)
        
        # Get file metadata
        row_count = len(df)
        column_count = len(df.columns)
        columns_list = df.columns.tolist()
        
        # Store each row in database
        for idx, row in df.iterrows():
            row_data = row.to_dict()
            # Handle NaN values
            for key, value in row_data.items():
                if pd.isna(value):
                    row_data[key] = None
            
            csv_data = CSVData(
                row_number=idx + 1,
                data_dict=row_data,
                csv_upload_id=csv_upload.id
            )
            db.session.add(csv_data)
        
        # Mark as processed
        csv_upload.mark_as_processed(row_count, column_count, columns_list)
        
        print(f"✅ Processed CSV: {csv_upload.original_filename} ({row_count} rows, {column_count} columns)")
        
    except Exception as e:
        csv_upload.mark_as_error(str(e))
        print(f"❌ Error processing CSV {csv_upload.original_filename}: {str(e)}")
        raise

@app.route('/api/hello')
def hello_api():
    return jsonify({'message': 'Hello from Flask API!'})

@app.route('/api/data', methods=['GET', 'POST'])
def handle_data():
    if request.method == 'POST':
        data = request.get_json()
        return jsonify({'received': data, 'status': 'success'})
    else:
        return jsonify({'data': 'Sample data from Flask'})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)