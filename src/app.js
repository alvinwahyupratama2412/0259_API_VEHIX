'use strict';

const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const errorHandler = require('./middlewares/error.middleware');
const userRoutes = require('./routes/user.routes');
const vehicleRoutes = require('./routes/vehicle.routes');
const vehicleImageRoutes = require('./routes/vehicle-image.routes');
const vehicleEstimationRoutes = require('./routes/vehicle-estimation.routes');
const vehicleAnalysisRoutes = require('./routes/vehicle-analysis.routes');
const favoriteRoutes = require('./routes/favorite.routes');
const addressRoutes = require('./routes/address.routes');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const listingRoutes = require('./routes/listing.routes');
const marketplaceRoutes = require('./routes/marketplace.routes');
const conversationRoutes = require('./routes/conversation.routes');
const offerRoutes = require('./routes/offer.routes');
const transactionRoutes = require('./routes/transaction.routes');
const mapRoutes = require('./routes/map.routes');
const chatbotRoutes = require('./routes/chatbot.routes');

const authRoutes = require('./routes/auth.routes');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
    : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
}));

// Body parser â€” harus sebelum routes
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/chatbot', express.static(path.join(__dirname, '..', 'public', 'chatbot'), {
  redirect: false,
}));
app.get('/chatbot', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'chatbot', 'index.html'));
});

// Rate limiter
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/vehicle-images', vehicleImageRoutes);
app.use('/api/users', userRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/maps', mapRoutes);
app.use('/api/chatbot', chatbotRoutes);
const swaggerCdnBase = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0';
const swaggerCsp = helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
    imgSrc: ["'self'", 'data:', 'https://cdn.jsdelivr.net'],
    connectSrc: ["'self'", 'https:'],
    fontSrc: ["'self'", 'data:', 'https://cdn.jsdelivr.net'],
  },
});

app.use(
  '/api-docs',
  swaggerCsp,
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCssUrl: `${swaggerCdnBase}/swagger-ui.css`,
    customJs: [
      `${swaggerCdnBase}/swagger-ui-bundle.js`,
      `${swaggerCdnBase}/swagger-ui-standalone-preset.js`,
    ],
  })
);
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'VEHIX API is running',
  });
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'VEHIX API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/vehicle-estimations', vehicleEstimationRoutes);
app.use('/api/vehicle-analysis', vehicleAnalysisRoutes);

app.use(errorHandler);

module.exports = app;

