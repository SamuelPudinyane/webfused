# Database Models for Admin Panel
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
import json

db = SQLAlchemy()

class User(db.Model):
    """Regular user model for front-end authentication"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(20), nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    email_verified = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    def __init__(self, first_name, last_name, email, password, phone=None):
        self.first_name = first_name
        self.last_name = last_name
        self.email = email
        self.phone = phone
        self.set_password(password)
    
    def set_password(self, password):
        """Hash and set password"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check if provided password matches hash"""
        return check_password_hash(self.password_hash, password)
    
    def update_last_login(self):
        """Update last login timestamp"""
        self.last_login = datetime.utcnow()
        db.session.commit()
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"
    
    def to_dict(self):
        return {
            'id': self.id,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'email': self.email,
            'phone': self.phone,
            'full_name': self.full_name,
            'is_active': self.is_active,
            'email_verified': self.email_verified,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }


class Admin(db.Model):
    """Admin user model for authentication"""
    __tablename__ = 'admins'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    is_super_admin = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime)
    
    # Relationships
    csv_uploads = db.relationship('CSVUpload', backref='uploaded_by', lazy=True)
    
    def __init__(self, username, email, password, first_name, last_name, is_super_admin=False):
        self.username = username
        self.email = email
        self.set_password(password)
        self.first_name = first_name
        self.last_name = last_name
        self.is_super_admin = is_super_admin
    
    def set_password(self, password):
        """Hash and set password"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check if provided password matches hash"""
        return check_password_hash(self.password_hash, password)
    
    def update_last_login(self):
        """Update last login timestamp"""
        self.last_login = datetime.utcnow()
        db.session.commit()
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'full_name': self.full_name,
            'is_active': self.is_active,
            'is_super_admin': self.is_super_admin,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }


class CSVUpload(db.Model):
    """Model to track CSV file uploads"""
    __tablename__ = 'csv_uploads'
    
    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)  # Size in bytes
    file_path = db.Column(db.String(500), nullable=False)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    processed = db.Column(db.Boolean, default=False)
    processed_date = db.Column(db.DateTime)
    row_count = db.Column(db.Integer, default=0)
    column_count = db.Column(db.Integer, default=0)
    columns_info = db.Column(db.Text)  # JSON string of column information
    status = db.Column(db.String(50), default='uploaded')  # uploaded, processing, completed, error
    error_message = db.Column(db.Text)
    
    # Foreign key
    admin_id = db.Column(db.Integer, db.ForeignKey('admins.id'), nullable=False)
    
    # Relationships
    csv_data = db.relationship('CSVData', backref='upload', lazy=True, cascade='all, delete-orphan')
    
    def __init__(self, filename, original_filename, file_size, file_path, admin_id):
        self.filename = filename
        self.original_filename = original_filename
        self.file_size = file_size
        self.file_path = file_path
        self.admin_id = admin_id
    
    def set_columns_info(self, columns_list):
        """Store column information as JSON"""
        self.columns_info = json.dumps(columns_list)
    
    def get_columns_info(self):
        """Retrieve column information from JSON"""
        if self.columns_info:
            return json.loads(self.columns_info)
        return []
    
    def mark_as_processed(self, row_count, column_count, columns_list):
        """Mark the CSV as processed with metadata"""
        self.processed = True
        self.processed_date = datetime.utcnow()
        self.row_count = row_count
        self.column_count = column_count
        self.set_columns_info(columns_list)
        self.status = 'completed'
        db.session.commit()
    
    def mark_as_error(self, error_message):
        """Mark the CSV processing as failed"""
        self.status = 'error'
        self.error_message = error_message
        db.session.commit()
    
    @property
    def file_size_mb(self):
        """Get file size in MB"""
        return round(self.file_size / (1024 * 1024), 2)
    
    def to_dict(self):
        return {
            'id': self.id,
            'filename': self.filename,
            'original_filename': self.original_filename,
            'file_size': self.file_size,
            'file_size_mb': self.file_size_mb,
            'upload_date': self.upload_date.isoformat() if self.upload_date else None,
            'processed': self.processed,
            'processed_date': self.processed_date.isoformat() if self.processed_date else None,
            'row_count': self.row_count,
            'column_count': self.column_count,
            'columns_info': self.get_columns_info(),
            'status': self.status,
            'error_message': self.error_message,
            'admin_id': self.admin_id,
            'uploaded_by_name': self.uploaded_by.full_name if self.uploaded_by else None
        }


class CSVData(db.Model):
    """Model to store actual CSV data"""
    __tablename__ = 'csv_data'
    
    id = db.Column(db.Integer, primary_key=True)
    row_number = db.Column(db.Integer, nullable=False)
    data = db.Column(db.Text, nullable=False)  # JSON string of row data
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Foreign key
    csv_upload_id = db.Column(db.Integer, db.ForeignKey('csv_uploads.id'), nullable=False)
    
    def __init__(self, row_number, data_dict, csv_upload_id):
        self.row_number = row_number
        self.set_data(data_dict)
        self.csv_upload_id = csv_upload_id
    
    def set_data(self, data_dict):
        """Store row data as JSON"""
        self.data = json.dumps(data_dict)
    
    def get_data(self):
        """Retrieve row data from JSON"""
        if self.data:
            return json.loads(self.data)
        return {}
    
    def to_dict(self):
        return {
            'id': self.id,
            'row_number': self.row_number,
            'data': self.get_data(),
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'csv_upload_id': self.csv_upload_id
        }


class SystemSettings(db.Model):
    """Model for storing system-wide settings"""
    __tablename__ = 'system_settings'
    
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False, index=True)
    value = db.Column(db.Text)
    description = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __init__(self, key, value, description=None):
        self.key = key
        self.value = value
        self.description = description
    
    @staticmethod
    def get_setting(key, default=None):
        """Get a setting value by key"""
        setting = SystemSettings.query.filter_by(key=key).first()
        return setting.value if setting else default
    
    @staticmethod
    def set_setting(key, value, description=None):
        """Set or update a setting"""
        setting = SystemSettings.query.filter_by(key=key).first()
        if setting:
            setting.value = value
            setting.updated_at = datetime.utcnow()
            if description:
                setting.description = description
        else:
            setting = SystemSettings(key=key, value=value, description=description)
            db.session.add(setting)
        db.session.commit()
        return setting
    
    def to_dict(self):
        return {
            'id': self.id,
            'key': self.key,
            'value': self.value,
            'description': self.description,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


# Database initialization functions
def create_tables(app):
    """Create all database tables"""
    with app.app_context():
        db.create_all()
        print(" Database tables created successfully!")


def create_default_admin(app):
    """Create default admin user if none exists"""
    with app.app_context():
        if Admin.query.count() == 0:
            default_admin = Admin(
                username='admin',
                email='admin@example.com',
                password='admin123',  # Change this in production!
                first_name='Admin',
                last_name='User',
                is_super_admin=True
            )
            db.session.add(default_admin)
            db.session.commit()
            print("Default admin user created!")
            print("   Username: admin")
            print("   Email: admin@example.com")
            print("   Password: admin123")
            print("   Please change the default password in production!")


def init_system_settings(app):
    """Initialize default system settings"""
    with app.app_context():
        default_settings = [
            ('max_upload_size_mb', '50', 'Maximum CSV upload size in MB'),
            ('allowed_extensions', 'csv,txt', 'Allowed file extensions for upload'),
            ('data_retention_days', '365', 'Number of days to retain CSV data'),
            ('site_name', 'Coaching Admin Panel', 'Name of the admin site'),
            ('maintenance_mode', 'false', 'Enable maintenance mode')
        ]
        
        for key, value, description in default_settings:
            if not SystemSettings.query.filter_by(key=key).first():
                SystemSettings.set_setting(key, value, description)
        
        print(" Default system settings initialized!")


def initialize_database(app):
    """Complete database initialization"""
    create_tables(app)
    create_default_admin(app)
    init_system_settings(app)
    print(" Database initialization complete!")