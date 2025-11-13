const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const GeneralHelper = require('../helpers/GeneralHelper');

class FileServiceOld {
  async uploadFiles(file, uploadPath, validationType = 'all') {
    try {
      const extension = path.extname(file.originalname).slice(1);

      // Validate extension
      if (!GeneralHelper.validateFileExtension(extension, validationType)) {
        return {
          fails: true,
          result: `Extension de fichier non autorisée: ${extension}`
        };
      }

      // Check file size (10MB max)
      const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10485760;
      if (file.size > maxSize) {
        return {
          fails: true,
          result: 'Le fichier ne doit pas dépasser 10 Mo'
        };
      }

      // Create upload directory if it doesn't exist
      const fullUploadPath = path.join(__dirname, '..', 'uploads', uploadPath);
      if (!fs.existsSync(fullUploadPath)) {
        fs.mkdirSync(fullUploadPath, { recursive: true });
      }

      // Generate unique filename
      const uniqueFilename = `${uuidv4()}.${extension}`;
      const filePath = path.join(uploadPath, uniqueFilename);
      const fullFilePath = path.join(fullUploadPath, uniqueFilename);

      // Move file to destination
      fs.writeFileSync(fullFilePath, file.buffer);

      return {
        fails: false,
        result: filePath.replace(/\\/g, '/')
      };
    } catch (error) {
      return {
        fails: true,
        result: `Erreur lors de l'upload: ${error.message}`
      };
    }
  }

  async deleteFile(filePath) {
    try {
      const fullPath = path.join(__dirname, '..', 'uploads', filePath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
      return true;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }
}

module.exports = FileServiceOld;