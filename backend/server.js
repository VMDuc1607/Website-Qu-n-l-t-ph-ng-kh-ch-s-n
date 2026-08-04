const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const http = require('http');
require('dotenv').config();

const { connectDB } = require('./config/database');
const { initSocket } = require('./config/socket');

const authRoutes = require('./routes/auth');
const hotelRoutes = require('./routes/hotels');
const bookingRoutes = require('./routes/bookings');
const roomRoutes = require('./routes/rooms');
const statsRoutes = require('./routes/stats');
const promoRoutes = require('./routes/promotions');
const contactRoutes = require('./routes/contacts');
const testimonialRoutes = require('./routes/testimonials');
const vnpayRoutes = require('./routes/vnpay');
const momoRoutes = require('./routes/momo');
const chatRoutes = require('./routes/chat');

const app = express();
const server = http.createServer(app);

// Khởi tạo Socket.io
const io = initSocket(server);

const PORT = process.env.PORT || 5002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/hotels', hotelRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/promotions', promoRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/vnpay', vnpayRoutes);
app.use('/api/momo', momoRoutes);
app.use('/api/chat', chatRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'eHotel.vn API is running', timestamp: new Date() });
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // Admin tham gia room riêng
  socket.on('join_admin', () => {
    socket.join('admin_room');
    console.log(`🛠️  Admin joined room: ${socket.id}`);
  });

  socket.on('disconnect', () => {
    console.log(`❌ Socket disconnected: ${socket.id}`);
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Start server
const startServer = async () => {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`🚀 eHotel.vn API server running on http://localhost:${PORT}`);
    console.log(`⚡ Socket.io is active`);
  });
};

startServer();