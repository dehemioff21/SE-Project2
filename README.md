# Buddy - Children's Learning Platform

A comprehensive role-based educational platform built with Node.js, Express, MongoDB, and vanilla JavaScript frontend.

## 🚀 Features

### Authentication System
- **Role-based login**: Admin, Student, Teacher
- **Secure JWT authentication** with bcrypt password hashing
- **Admin privileges**: Only admin can register new students and teachers
- **Auto-redirect**: Users are redirected to their respective dashboards upon login

### User Roles

#### Admin Dashboard
- **Hardcoded credentials**: `bubblyofficial@gmail.com` / `Adminbub26`
- **User Management**: Register new students and teachers
- **Dashboard Statistics**: View total users, students, and teachers
- **Full System Access**: Complete administrative control

#### Student Dashboard
- **Personal Information**: View profile details
- **Course Access**: (Feature placeholders for future development)
- **Assignment Management**: (Feature placeholders)
- **Grades Tracking**: (Feature placeholders)

#### Teacher Dashboard
- **Teaching Tools**: Course and student management features
- **Class Statistics**: View student counts and assignments
- **Resource Management**: (Feature placeholders for future development)

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd "SE Project_Child"
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   ```

3. **Configure Environment**
   ```bash
   cp .env.example .env
   ```
   Edit the `.env` file with your configuration:
   ```
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/buddy_db
   JWT_SECRET=your_secure_jwt_secret_key
   ```

4. **Start the Application**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Access the Application**
   - Frontend: http://localhost:5000
   - API: http://localhost:5000/api

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/profile` - Get current user profile

### User Management
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/user/all` - Get all users (Admin only)

## Usage

### Frontend Usage
1. Open http://localhost:5000 in your browser
2. Navigate through the homepage sections
3. Click "Login" or "Get Started" to access the login page
4. Use any index number (minimum 3 characters) and password (minimum 4 characters) to login

### API Usage
```javascript
// Register new user
const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        indexNo: 'STU001',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
    })
});

// Login user
const loginResponse = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        indexNo: 'STU001',
        password: 'password123'
    })
});
```

## Development

### Frontend Development
- All frontend files are in the `/frontend` directory
- Static files are served directly by the Express server
- No build process required for basic HTML/CSS/JS

### Backend Development
- Use `npm run dev` for development with auto-restart
- Add new routes in `/routes` directory
- Add new models in `/models` directory
- Add controllers in `/controllers` directory

### Database Schema

#### User Model
```javascript
{
    indexNo: String (required, unique),
    password: String (required, hashed),
    email: String (optional, validated),
    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    role: String (enum: 'student', 'teacher', 'admin'),
    isActive: Boolean,
    lastLogin: Date,
    profile: {
        avatar: String,
        grade: String,
        school: String,
        interests: [String]
    },
    timestamps: true
}
```

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- CORS protection
- Environment variable configuration
- Role-based access control

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please contact [your-email@example.com] or create an issue in the repository.