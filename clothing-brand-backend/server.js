import express from 'express';
import './utils/asyncErrors.js';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import compression from 'compression';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import productRoutes from './routes/productRoutes.js';
import userRoutes from './routes/userRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import bannerRoutes from './routes/bannerRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import shiprocketRoutes from './routes/shiprocketRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import sitemapRoutes from './routes/sitemapRoutes.js';
import merchantRoutes, { loadAllProducts } from './routes/merchantRoutes.js';
import { scheduleNightlySync } from './utils/googleMerchant.js';
import contactRoutes from './routes/contactRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Render sits behind a proxy; needed so req.ip is the visitor's IP (used by rate limiting)
app.set('trust proxy', 1);

// Middleware - Compression middleware (must be before routes)
app.use(compression()); // Compress responses

// Middleware - CORS
app.use(cors({
  origin: function (origin, callback) {
    // Explicitly allow the origin that is making the request.
    // If no origin is provided or it is 'null' (e.g. Google Search App on iOS), fallback to main domain.
    if (!origin || origin === 'null') {
      callback(null, 'https://gulfashion.store');
    } else {
      callback(null, origin);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'X-Order-Token']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/shiprocket', shiprocketRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/merchant', merchantRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api', sitemapRoutes);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV === 'production') {
  // In split architecture (Hostinger + Render), backend only acts as API
  // app.use(express.static(path.join(__dirname, '../dist')));
  // app.get('*', (req, res) => {
  //   res.sendFile(path.resolve(__dirname, '..', 'dist', 'index.html'));
  // });
  app.get('/', (req, res) => res.send('Clothing Brand API is running...'));
} else {
  app.get('/', (req, res) => {
    res.send('Clothing Brand API is running...');
  });
}

app.use(notFound);
app.use(errorHandler);

// Last line of defence: log stray async errors instead of letting them crash the server
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

const PORT = process.env.PORT || 5000;

// Full Google Merchant Center sync every night (only runs once the service account key is set)
scheduleNightlySync(loadAllProducts);

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
