const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const config = require('./src/config');
const { connectDB } = require('./src/config/database');
const { errorHandler, asyncHandler } = require('./src/middleware/errorHandler');

// Import routes
const authRoutes = require('./src/routes/authRoutes');
const membershipRoutes = require('./src/routes/membershipRoutes');
const attendanceRoutes = require('./src/routes/attendanceRoutes');
const trainerRoutes = require('./src/routes/trainerRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

// Initialize Express app
const app = express();

// Connect to database
connectDB();

// Security Middleware
app.use(helmet());

// CORS Middleware
app.use(
  cors({
    origin: config.corsOrigin.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate Limiting
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  message: 'Too many requests from this IP, please try again later.',
});

app.use(limiter);

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/memberships', membershipRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/trainers', trainerRoutes);
app.use('/api/v1/admin', adminRoutes);

// Welcome endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Gym Membership Management System API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      memberships: '/api/v1/memberships',
      attendance: '/api/v1/attendance',
      trainers: '/api/v1/trainers',
      admin: '/api/v1/admin',
      health: '/health',
    },
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Global Error Handler
app.use(errorHandler);

// Start server
const PORT = config.port;

const server = app.listen(PORT, () => {
  console.log(`\n✓ Server is running on port ${PORT}`);
  console.log(`✓ Environment: ${config.nodeEnv}`);
  console.log(`✓ API Documentation: http://localhost:${PORT}\n`);
});

// Graceful Shutdown
process.on('SIGTERM', async () => {
  console.log('\n✓ SIGTERM received, shutting down gracefully...');
  server.close(async () => {
    await require('./src/config/database').disconnectDB();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('\n✓ SIGINT received, shutting down gracefully...');
  server.close(async () => {
    await require('./src/config/database').disconnectDB();
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
  process.exit(1);
});

module.exports = app;
