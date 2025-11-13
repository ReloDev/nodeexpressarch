require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const path = require('path');
const db = require('./config/db');
const chatRoutes = require('./routes/chatRoutes');
const webRoutes = require('./routes/webRoutes');
const { verifySocketToken } = require('./middleware/JwtAuthMiddleware');
const { setupSwagger } = require('./swagger'); 

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin:  '*',
    methods: ['GET', 'POST'],
    credentials: true
  }
});


// === Configuration du moteur de vues ===
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/chats', chatRoutes);
app.use('/', webRoutes);


// === Dossier public pour les fichiers statiques ===
app.use(express.static(path.join(__dirname, 'public')));






// Swagger Documentation
setupSwagger(app);

// Socket.IO Authentication Middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = await verifySocketToken(token);
    socket.userId = decoded.userId;
    socket.userReference = decoded.reference;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});

// Socket.IO Connection
const userSockets = new Map();

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId}`);
  
  userSockets.set(socket.userId, socket.id);
  socket.join(`user_${socket.userId}`);

  socket.on('join_chat', (chatId) => {
    socket.join(`chat_${chatId}`);
    console.log(`User ${socket.userId} joined chat ${chatId}`);
  });

  socket.on('leave_chat', (chatId) => {
    socket.leave(`chat_${chatId}`);
    console.log(`User ${socket.userId} left chat ${chatId}`);
  });

  socket.on('send_message', async (data) => {
    try {
      io.to(`chat_${data.chatId}`).emit('new_message', data);
      
      if (data.receiverId) {
        io.to(`user_${data.receiverId}`).emit('new_message', data);
      }
    } catch (error) {
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('typing', (data) => {
    socket.to(`chat_${data.chatId}`).emit('user_typing', {
      userId: socket.userId,
      chatId: data.chatId,
      isTyping: data.isTyping
    });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.userId}`);
    userSockets.delete(socket.userId);
  });
});

app.set('io', io);

// Database sync and server start
const PORT = process.env.PORT || 4000;

db.sequelize.sync({ alter: false })
  .then(() => {
    console.log('Database synced successfully');
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`); // ← AJOUTER
    });
  })
  .catch((err) => {
    console.error('Unable to sync database:', err);
  });

module.exports = { io, userSockets };