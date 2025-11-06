# Eliyahu Frost - Life Coach & Trainer Web Application

A comprehensive Flask web application for a professional life coaching and fitness training business. Features user registration, authentication, admin panel with CSV management, and a modern responsive design.

## ✨ Features

### 🌟 **User Features**
- **Professional Landing Page**: Modern, responsive coaching website
- **User Registration & Authentication**: Secure account creation and login
- **Session Management**: Persistent login sessions with automatic logout
- **User Dashboard**: Personalized user interface after login
- **Dynamic Navigation**: Login/Logout buttons that update based on session status

### 🔐 **Admin Features**  
- **Admin Panel**: Comprehensive admin dashboard
- **CSV Upload & Management**: Upload, process, and manage CSV files
- **Data Processing**: Automatic CSV parsing with pandas integration
- **File Management**: Download, view, and delete uploaded files
- **Database Storage**: All CSV data stored in SQLite database

### 🛠️ **Technical Features**
- **Flask Framework**: Modern Python web framework
- **SQLite Database**: Local database with SQLAlchemy ORM
- **Session Management**: Secure user sessions with Flask sessions
- **File Upload**: Secure file handling with validation
- **REST API**: JSON API endpoints for frontend integration
- **Responsive Design**: Mobile-friendly UI with Font Awesome icons

## 📁 Project Structure

```
test/
├── app.py                    # Main Flask application
├── models.py                 # Database models and ORM
├── requirements.txt          # Python dependencies  
├── README.md                 # Setup instructions
├── coaching_admin.db         # SQLite database (auto-created)
├── uploads/                  # CSV upload directory (auto-created)
├── templates/                # Jinja2 HTML templates
│   ├── index.html           # Main landing page
│   ├── login.html           # User login/registration page
│   ├── user_dashboard.html  # User dashboard after login
│   └── admin/               # Admin panel templates
│       ├── dashboard.html   # Admin main dashboard
│       ├── login.html       # Admin login page
│       ├── uploads.html     # CSV uploads management
│       └── view_upload.html # Individual CSV file details
└── static/                  # Static assets
    ├── css/                 # Stylesheets
    │   ├── style.css       # Main website styles
    │   ├── login.css       # Login page styles
    │   └── admin.css       # Admin panel styles
    ├── js/                 # JavaScript files
    │   ├── main.js         # Homepage functionality
    │   ├── login.js        # Login/registration logic
    │   └── admin.js        # Admin panel functionality
    └── images/             # Website images and assets
```

## 🚀 Setup Instructions

### 1. Clone the Repository

```bash
# Clone the repository (if using Git)
git clone <repository-url>
cd test

# Or download and extract the project files
# Then navigate to the project directory
cd test
```

### 2. Create Virtual Environment

```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment (Windows)
.venv\Scripts\activate

# Activate virtual environment (macOS/Linux)  
source .venv/bin/activate
```

### 3. Install Dependencies

```bash
# Install all required Python packages from requirements.txt
pip install -r requirements.txt

# Or install manually:
# pip install flask flask-cors flask-sqlalchemy werkzeug pandas python-dotenv
```

### 4. Initialize Database

The application will automatically create the database and tables on first run, including:
- **Default admin user**: `admin` / `admin123`
- **User management tables**
- **CSV upload management tables**

### 5. Run the Application

```bash
# Start the Flask application
python app.py
```

The application will be available at:
- **Main Website**: http://127.0.0.1:5000/home  
- **User Login**: http://127.0.0.1:5000/login
- **Admin Panel**: http://127.0.0.1:5000/admin/login

## 🔐 Default Login Credentials

### Admin Access
- **URL**: http://127.0.0.1:5000/admin/login
- **Username**: `admin`
- **Password**: `admin123`

### User Registration
- Users can register new accounts at: http://127.0.0.1:5000/login
- No default user accounts (create your own)

## 🎯 Usage Guide

### **For Users:**
1. **Visit**: http://127.0.0.1:5000/home
2. **Register**: Click "LOGIN" → "Create Account" 
3. **Login**: Use your credentials to access dashboard
4. **Explore**: Browse the coaching services and pricing

### **For Admins:**
1. **Login**: http://127.0.0.1:5000/admin/login
2. **Dashboard**: View upload statistics and recent files
3. **Upload CSV**: Use the upload form to add new data files
4. **Manage Data**: View, download, or delete uploaded files

## 🔧 API Endpoints

### **User Authentication**
- `POST /api/register` - Register new user account
- `POST /api/login` - User login  
- `POST /api/logout` - User logout
- `GET /api/login-status` - Check current login status

### **Admin Routes**
- `GET /admin` - Admin dashboard (login required)
- `POST /admin/upload` - Upload CSV files (login required)
- `GET /admin/uploads` - View all uploads (login required)

### **Public Routes**
- `GET /home` - Main coaching website
- `GET /` - Login page (redirects if logged in)
- `GET /dashboard` - User dashboard (login required)

## 🗃️ Database Schema

### **Users Table**
- User accounts, passwords (hashed), registration dates
- Profile information and login tracking

### **Admins Table**  
- Admin accounts with elevated permissions
- Separate from regular users for security

### **CSV Upload Management**
- File metadata, upload dates, processing status
- Links to admin who uploaded each file

### **CSV Data Storage**
- Parsed CSV content stored as JSON
- Queryable and manageable through admin panel

## 🛡️ Security Features

- **Password Hashing**: Werkzeug security for safe password storage
- **Session Management**: Flask sessions with secure cookie handling  
- **File Validation**: Only CSV files accepted for upload
- **Admin Protection**: Admin routes require authentication
- **SQL Injection Protection**: SQLAlchemy ORM prevents SQL injection

## 🚨 Troubleshooting

### **Common Issues:**

**1. ModuleNotFoundError for pandas:**
```bash
# Ensure virtual environment is activated
.venv\Scripts\activate
pip install pandas
```

**2. Database Permission Errors:**
```bash
# Check file permissions in project directory
# Ensure the application has write access
```

**3. Port Already in Use:**
```bash
# The app runs on port 5000 by default
# Kill existing processes or change port in app.py
```

**4. Static Files Not Loading:**
```bash
# Ensure static/ directory exists with all CSS/JS files
# Check browser developer tools for 404 errors
```

## 🔄 Development

### **Adding New Features:**
1. **Routes**: Add new endpoints in `app.py`
2. **Templates**: Create HTML files in `templates/`
3. **Models**: Extend database models in `models.py`  
4. **Styles**: Update CSS files in `static/css/`

### **Database Changes:**
```python
# After modifying models.py
from models import db
with app.app_context():
    db.create_all()
```

## 📝 License

This project is for educational and business use. Modify as needed for your coaching business requirements.