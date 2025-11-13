const express = require('express');
const router = express.Router();
const multer = require('multer');

// === Configuration de Multer pour les uploads ===
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10 Mo
  }
});

// === Route Vue simple ===
router.get('/', (req, res) => {
  res.render('index');
});

// === Export du router ===
module.exports = router;
