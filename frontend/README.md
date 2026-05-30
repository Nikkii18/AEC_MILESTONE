# Gym Membership Frontend

A lightweight static frontend for the Gym Membership Management System API.

## Features

- Register
- Login
- View membership plans
- Subscribe to a plan
- View current subscription
- Profile status

## How to run

### Option 1: Use Python HTTP server

```bash
cd frontend
python -m http.server 3000
```

Then open:

```
http://localhost:3000
```

### Option 2: Use VS Code Live Server

- Install Live Server extension
- Open `frontend/index.html`
- Click `Go Live`
- Make sure the address is `http://localhost:3000` or `http://127.0.0.1:3000`

## Notes

- The backend must be running on `http://localhost:5000`
- CORS is enabled for `http://localhost:3000`
- If you want a different port, update `frontend/app.js` and backend CORS config as needed

## Backend API used

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/memberships/plans`
- `POST /api/v1/memberships/subscribe`
- `GET /api/v1/memberships/subscription`
