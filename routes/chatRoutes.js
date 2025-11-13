const express = require('express');
const router = express.Router();
const multer = require('multer');
const { JwtAuthMiddleware } = require('../middleware/JwtAuthMiddleware');
const ChatController = require('../controllers/ChatController');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 // 10MB
  }
});

router.get('/', (req, res) => {
  res.send('helloworld');
});

// All routes require authentication
router.use(JwtAuthMiddleware);

// POST /api/chats/:senderReference/:receiverReference
// Create chat with message
router.post(
  '/:senderReference/:receiverReference',
  upload.array('files', 10),
  (req, res) => ChatController.createChatWithMessage(req, res)
);

// GET /api/chats/model-chats/:model_type/:model_reference
// Get all chats for a specific model
router.get(
  '/model-chats/:modelType/:modelReference',
  (req, res) => ChatController.getModelChat(req, res)
);

// GET /api/chats/messages/:chat_reference
// Get messages for a specific chat
router.get(
  '/messages/:chatReference',
  (req, res) => ChatController.getChatMessages(req, res)
);



module.exports = router;