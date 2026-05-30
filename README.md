# Gym Membership Management System

A secure, scalable backend management system for gym and fitness center operations built with Node.js, Express.js, MongoDB, and JWT authentication.

## 🎯 Features

### Authentication Module
- User registration and login with JWT tokens
- Access token + refresh token mechanism
- Password hashing using bcrypt
- Role-based authorization (Admin, Trainer, Member)
- Email verification and password reset

### Membership Module
- Subscription plan management
- Membership renewals
- Subscription status tracking
- Expiry date management
- Automatic and manual renewals

### Trainer & Workout Module
- Trainer profile management
- Trainer-member assignments
- Workout plan creation and management
- Exercise tracking
- Fitness progress monitoring

### Attendance Module
- Daily check-in/check-out
- Attendance history tracking
- Monthly attendance reports
- Active member tracking
- One attendance entry per member per day

### Admin Module
- User management (create, read, update, delete)
- Block/unblock functionality
- Dashboard statistics
- Revenue and attendance reports
- Membership analytics
- Data export capabilities

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcryptjs
- **Input Validation:** express-validator, Joi
- **Security:** Helmet, CORS, Rate Limiting
- **Environment:** dotenv

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd gym-membership-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set the following:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/gym_membership_db
   JWT_SECRET=your_super_secret_jwt_key
   JWT_REFRESH_SECRET=your_super_secret_refresh_token_key
   JWT_EXPIRE=7d
   JWT_REFRESH_EXPIRE=30d
   BCRYPT_ROUNDS=10
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Start MongoDB** (if running locally)
   ```bash
   mongod
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

   Or for production:
   ```bash
   npm start
   ```

The server will start on `http://localhost:5000`

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api/v1
```

### Authentication Endpoints

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "password": "SecurePass123",
  "role": "member"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

#### Refresh Access Token
```http
POST /auth/refresh-token
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}
```

#### Get Current User
```http
GET /auth/me
Authorization: Bearer <accessToken>
```

#### Update Profile
```http
PUT /auth/profile
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Doe",
  "phone": "9876543210",
  "address": {
    "street": "123 Main St",
    "city": "City",
    "state": "State",
    "zipCode": "12345",
    "country": "Country"
  }
}
```

#### Change Password
```http
POST /auth/change-password
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "oldPassword": "OldPass123",
  "newPassword": "NewPass123"
}
```

#### Logout
```http
POST /auth/logout
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}
```

### Membership Endpoints

#### Create Membership Plan (Admin)
```http
POST /memberships/plans
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "planName": "Gold Plan",
  "description": "Premium gym membership",
  "price": {
    "amount": 50,
    "currency": "USD"
  },
  "duration": {
    "value": 1,
    "unit": "months"
  },
  "features": ["24/7 Access", "Personal Trainer", "Swimming Pool"],
  "discount": {
    "percentage": 10,
    "validUntil": "2025-12-31"
  }
}
```

#### Get All Plans
```http
GET /memberships/plans?page=1&limit=10&status=active
```

#### Subscribe to Plan (Member)
```http
POST /memberships/subscribe
Authorization: Bearer <memberToken>
Content-Type: application/json

{
  "planId": "65abc..."
}
```

#### Get Member Subscription
```http
GET /memberships/subscription
Authorization: Bearer <memberToken>
```

#### Renew Subscription (Member)
```http
POST /memberships/renew
Authorization: Bearer <memberToken>
```

#### Cancel Subscription (Member)
```http
POST /memberships/cancel
Authorization: Bearer <memberToken>
Content-Type: application/json

{
  "reason": "Moving to another gym"
}
```

### Attendance Endpoints

#### Check-In (Member)
```http
POST /attendance/check-in
Authorization: Bearer <memberToken>
```

Response:
```json
{
  "success": true,
  "message": "Check-in successful",
  "data": {
    "attendance": {
      "_id": "...",
      "memberId": "...",
      "checkInTime": "2024-05-29T10:30:00.000Z",
      "status": "checked-in"
    }
  }
}
```

#### Check-Out (Member)
```http
POST /attendance/check-out/:attendanceId
Authorization: Bearer <memberToken>
```

#### Get Attendance History (Member)
```http
GET /attendance/history?page=1&limit=10&startDate=2024-05-01&endDate=2024-05-31
Authorization: Bearer <memberToken>
```

#### Get Attendance Statistics (Member)
```http
GET /attendance/statistics?startDate=2024-05-01&endDate=2024-05-31
Authorization: Bearer <memberToken>
```

#### Get All Members Attendance (Admin/Trainer)
```http
GET /attendance/all?page=1&limit=10&date=2024-05-29
Authorization: Bearer <adminToken>
```

#### Get Active Members (Admin/Trainer)
```http
GET /attendance/active-members
Authorization: Bearer <adminToken>
```

#### Generate Monthly Report (Admin/Trainer)
```http
GET /attendance/report/5/2024
Authorization: Bearer <adminToken>
```

### Trainer Endpoints

#### Create Trainer Profile (Trainer)
```http
POST /trainers/profile
Authorization: Bearer <trainerToken>
Content-Type: application/json

{
  "specialization": ["Weight Training", "Cardio", "Yoga"],
  "experience": {
    "years": 5,
    "summary": "5 years of fitness training experience"
  },
  "hourlyRate": {
    "amount": 50,
    "currency": "USD"
  },
  "bio": "Certified fitness trainer with 5 years experience"
}
```

#### Get Trainer Profile
```http
GET /trainers/profile/:trainerId
```

#### Get All Trainers
```http
GET /trainers?page=1&limit=10&specialization=Yoga
```

#### Assign Member to Trainer (Trainer)
```http
POST /trainers/assign-member
Authorization: Bearer <trainerToken>
Content-Type: application/json

{
  "memberId": "65abc..."
}
```

#### Create Workout (Trainer)
```http
POST /trainers/workouts
Authorization: Bearer <trainerToken>
Content-Type: application/json

{
  "memberId": "65abc...",
  "title": "Full Body Workout",
  "description": "Comprehensive full body training",
  "difficulty": "intermediate",
  "exercises": [
    {
      "name": "Push-ups",
      "sets": 3,
      "reps": 15,
      "duration": { "value": 0, "unit": "minutes" },
      "weight": { "value": 0, "unit": "kg" }
    }
  ],
  "schedule": {
    "startDate": "2024-05-29",
    "daysPerWeek": 3,
    "scheduleDays": [
      { "day": "Monday", "time": "10:00 AM" },
      { "day": "Wednesday", "time": "10:00 AM" },
      { "day": "Friday", "time": "10:00 AM" }
    ]
  },
  "goals": ["Build muscle", "Improve strength"]
}
```

#### Get Member Workouts (Member)
```http
GET /trainers/workouts?page=1&limit=10
Authorization: Bearer <memberToken>
```

#### Update Workout (Trainer)
```http
PUT /trainers/workouts/:workoutId
Authorization: Bearer <trainerToken>
Content-Type: application/json

{
  "title": "Updated Workout Title",
  "exercises": [...]
}
```

#### Complete Workout Session (Trainer)
```http
POST /trainers/workouts/:workoutId/complete
Authorization: Bearer <trainerToken>
```

### Admin Endpoints

#### Get All Users
```http
GET /admin/users?page=1&limit=10&role=member&status=active
Authorization: Bearer <adminToken>
```

#### Get User by ID
```http
GET /admin/users/:userId
Authorization: Bearer <adminToken>
```

#### Update User (Admin)
```http
PUT /admin/users/:userId
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Doe",
  "role": "trainer",
  "status": "active"
}
```

#### Block/Unblock User (Admin)
```http
POST /admin/users/:userId/toggle-status
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "status": "blocked"
}
```

#### Delete User (Admin)
```http
DELETE /admin/users/:userId
Authorization: Bearer <adminToken>
```

#### Get Dashboard Statistics (Admin)
```http
GET /admin/dashboard/stats
Authorization: Bearer <adminToken>
```

#### Get Revenue Report (Admin)
```http
GET /admin/reports/revenue?startDate=2024-05-01&endDate=2024-05-31
Authorization: Bearer <adminToken>
```

#### Get Attendance Report (Admin)
```http
GET /admin/reports/attendance?page=1&limit=10&startDate=2024-05-01&endDate=2024-05-31
Authorization: Bearer <adminToken>
```

#### Get Membership Report (Admin)
```http
GET /admin/reports/membership?page=1&limit=10
Authorization: Bearer <adminToken>
```

#### Export Data (Admin)
```http
GET /admin/export/:dataType
Authorization: Bearer <adminToken>

# dataType can be: users, subscriptions, attendance, reports
```

## 🔒 Security Features

- **JWT Authentication:** Secure token-based authentication
- **Password Hashing:** bcrypt with configurable salt rounds
- **Rate Limiting:** Protect against brute force attacks
- **CORS:** Controlled cross-origin requests
- **Helmet:** Security headers protection
- **Input Validation:** Comprehensive input validation with express-validator
- **Role-Based Access Control:** Three-tier authorization system
- **Refresh Tokens:** Secure token refresh mechanism

## 📊 Database Schema

### User Model
- Personal information (name, email, phone)
- Authentication credentials
- Role and status
- Account verification status
- Last login timestamp
- Refresh tokens

### Membership Plan Model
- Plan details (name, description, price)
- Duration and features
- Discount information
- Active/inactive status

### Member Subscription Model
- Subscription details
- Payment status and transaction tracking
- Auto-renewal configuration
- Cancellation information

### Trainer Profile Model
- Specializations and certifications
- Experience and hourly rates
- Availability schedule
- Assigned members list
- Rating and reviews

### Workout Model
- Exercise details
- Schedule information
- Difficulty level
- Progress tracking

### Attendance Model
- Check-in/check-out times
- Duration calculation
- Notes and equipment used

### Monthly Attendance Report Model
- Aggregated monthly attendance data
- Attendance percentage
- Subscription status verification

## 🧪 Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errorCode": "ERROR_CODE",
  "errors": [
    {
      "field": "fieldName",
      "message": "Validation message"
    }
  ]
}
```

### Common Error Codes
- `INVALID_CREDENTIALS` - Login failed
- `NO_ACTIVE_SUBSCRIPTION` - No active membership
- `ALREADY_CHECKED_IN` - Already checked in today
- `USER_NOT_FOUND` - User does not exist
- `PLAN_NOT_FOUND` - Membership plan not found
- `FORBIDDEN` - Access denied
- `INVALID_TOKEN` - Token validation failed

## 📈 Project Structure

```
gym-membership-system/
├── src/
│   ├── config/              # Configuration files
│   │   ├── index.js        # Main config
│   │   └── database.js     # MongoDB connection
│   ├── controllers/         # Request handlers
│   │   ├── authController.js
│   │   ├── membershipController.js
│   │   ├── attendanceController.js
│   │   ├── trainerController.js
│   │   └── adminController.js
│   ├── models/             # Database schemas
│   │   ├── User.js
│   │   ├── Membership.js
│   │   ├── Trainer.js
│   │   └── Attendance.js
│   ├── routes/             # API routes
│   │   ├── authRoutes.js
│   │   ├── membershipRoutes.js
│   │   ├── attendanceRoutes.js
│   │   ├── trainerRoutes.js
│   │   └── adminRoutes.js
│   ├── middleware/         # Express middleware
│   │   ├── auth.js        # Authentication/Authorization
│   │   └── errorHandler.js
│   ├── validators/         # Input validation
│   │   └── index.js
│   └── utils/             # Utility functions
│       └── tokenUtils.js
├── server.js              # Main entry point
├── package.json
├── .env.example
└── README.md
```

## 🔧 Development

### Running Tests
```bash
npm test
```

### Development Mode with Hot Reload
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

## 🚢 Deployment

1. **Set production environment variables** in `.env`
2. **Ensure MongoDB is accessible** from production server
3. **Install dependencies:** `npm install --production`
4. **Run the server:** `npm start`

### Using PM2 for Process Management
```bash
npm install -g pm2
pm2 start server.js --name "gym-api"
pm2 save
pm2 startup
```

## 📝 API Response Format

All API responses follow this format:

**Success Response:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error message",
  "errorCode": "ERROR_CODE"
}
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🐛 Support

For issues, questions, or suggestions, please create an issue in the repository.

## 🙏 Acknowledgments

- Express.js documentation
- MongoDB documentation
- Security best practices from OWASP
- Node.js best practices

---

**Happy Coding! 🚀**
