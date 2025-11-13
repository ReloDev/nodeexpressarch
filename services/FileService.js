const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const FormData = require('form-data');
const axios = require('axios');
const GeneralHelper = require('../helpers/GeneralHelper');
const FileServiceTraitement = require('./FileServiceTraitement');

class FileService {
  constructor() {
    this.apiKey = process.env.FILE_STORAGE_KEY;
    this.storeUrl = process.env.FILE_STORAGE_URL;
    this.updateUrl = process.env.FILE_STORAGE_UPDATE_URL;
    this.destoreUrl = process.env.FILE_STORAGE_DESTORE_URL;
  }

  /**
   * Upload de fichiers (single ou multiple)
   */
  async uploadFiles(files, directory, type) {
    if (Array.isArray(files)) {
      return await this.uploadMultipleFiles(files, directory, type);
    }
    return await this.uploadSingleFile(files, directory, type);
  }

  /**
   * Upload multiple files
   */
  async uploadMultipleFiles(files, directory, type) {
    const paths = [];

    for (const file of files) {
      if (file && file.buffer) {
        const result = await this.uploadSingleFile(file, directory, type);
        if (result.fails) {
          return result;
        }
        paths.push(result);
      }
    }

    return paths;
  }

  /**
   * Upload single file
   */
  async uploadSingleFile(compressedFile, directory, type) {
    return await this.handleFileTransfer(
      compressedFile,
      directory,
      type,
      this.storeUrl
    );
  }

  /**
   * Update file (replace existing)
   */
  async updateFile(compressedFile, oldFullPath, directory, type) {
    return await this.handleFileTransfer(
      compressedFile,
      directory,
      type,
      this.updateUrl,
      oldFullPath
    );
  }

  /**
   * Gestion du transfert de fichier vers le serveur de stockage
   */
  async handleFileTransfer(compressedFile, directory, type, url, oldFullPath = null) {
    try {
      const allowedExtensions = this.getAllowedExtensions(type);

      // Traiter le fichier (gérer les chunks vidéo si nécessaire)
      const processedFile = await FileServiceTraitement.getFile(compressedFile);

      const extension = path.extname(processedFile.originalname).slice(1).toLowerCase();

      // Validation de l'extension
      if (!allowedExtensions.includes(extension)) {
        return this.generateErrorResponse(allowedExtensions, extension);
      }

      // Vérifier que le fichier existe et est lisible
      if (!processedFile.buffer && !fs.existsSync(processedFile.path)) {
        throw new Error('Le fichier compressé est inaccessible ou corrompu');
      }

      const filename = this.sanitizeFilename(processedFile.originalname);

      // Créer le FormData
      const formData = new FormData();
      formData.append('directory', directory);
      formData.append('key', this.apiKey);

      // Ajouter le fichier
      if (processedFile.buffer) {
        formData.append('file', processedFile.buffer, filename);
      } else if (processedFile.path) {
        formData.append('file', fs.createReadStream(processedFile.path), filename);
      }

      // Ajouter l'ancien chemin si fourni (pour update)
      if (oldFullPath) {
        formData.append('fullpath', oldFullPath);
      }

      // Log pour debug
      console.log('📤 Envoi vers:', url);
      console.log('📁 Fichier:', filename);
      console.log('📂 Directory:', directory);

      // Envoyer vers le serveur de stockage
      const response = await axios.post(url, formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 120000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });

      const data = response.data;

      // Log de la réponse complète
      console.log('✅ Réponse API:', JSON.stringify(data, null, 2));

      if (!data.success) {
        const errorMsg = data.message || data.error || JSON.stringify(data);
        throw new Error(`Échec de l'API de stockage: ${errorMsg}`);
      }

      // Nettoyer le fichier temporaire si nécessaire
      if (processedFile.path && processedFile.path.includes('compressed_')) {
        try {
          fs.unlinkSync(processedFile.path);
        } catch (err) {
          console.warn('⚠️ Impossible de supprimer le fichier temporaire:', err.message);
        }
      }

      return {
        fails: false,
        result: data.result,
        full_path: data.full_path,
        compressed: true
      };

    } catch (error) {
      // Erreur détaillée pour les erreurs HTTP
      if (error.response) {
        const errorData = error.response.data;
        console.error('❌ Erreur HTTP:', error.response.status);
        console.error('📄 Détails:', JSON.stringify(errorData, null, 2));
        
        return {
          fails: true,
          success: false,
          result: `Erreur HTTP ${error.response.status}: ${errorData.message || errorData.error || JSON.stringify(errorData)}`
        };
      }
      
      // Erreur réseau ou autre
      console.error('❌ Erreur:', error.message);
      if (error.stack) {
        console.error('Stack:', error.stack);
      }

      return {
        fails: true,
        success: false,
        result: `Erreur : ${error.message}`
      };
    }
  }

  /**
   * Supprimer un fichier du serveur de stockage
   */
  async destore(fullpath, key = 'aloa') {
    if (!fullpath) return;

    try {
      const formData = new FormData();
      formData.append('fullpath', fullpath);
      formData.append('key', key);

      const response = await axios.post(this.destoreUrl, formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 120000
      });

      if (response.status < 200 || response.status >= 300) {
        throw new Error(`Échec du déstockage du fichier. Statut HTTP: ${response.status}`);
      }

      return true;

    } catch (error) {
      throw new Error(`Erreur lors du déstockage du fichier : ${error.message}`);
    }
  }

  /**
   * Déterminer le type de fichier
   */
  getFileType(filename) {
    const extension = path.extname(filename).slice(1).toLowerCase();

    const imageExtensions = this.getAllowedExtensions('extensionImage')
      .filter(ext => ext !== 'svg');
    const videoExtensions = this.getAllowedExtensions('extensionVideo');
    const audioExtensions = this.getAllowedExtensions('extensionAudio');
    const documentExtensions = this.getAllowedExtensions('extensionDocument');

    if (imageExtensions.includes(extension)) return 'image';
    if (videoExtensions.includes(extension)) return 'video';
    if (audioExtensions.includes(extension)) return 'audio';
    if (documentExtensions.includes(extension)) return 'document';

    return 'other';
  }

  /**
   * Obtenir les extensions autorisées par type
   */
  getAllowedExtensions(type) {
    const extensions = {
      extensionImage: [
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'tiff', 'heic', 'heif', 'ico', 'avif'
      ],
      extensionVideo: [
        'mp4', 'mov', 'avi', 'mkv', 'mpeg', 'webm', 'flv', 'wmv', '3gp', 'm4v'
      ],
      extensionAudio: [
        'mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'wma', 'aiff', 'alac'
      ],
      extensionDocument: [
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'txt', 'rtf', 'csv'
      ],
      extensionImageVideo: [
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'avif', 'tiff', 'heic', 'heif', 'ico',
        'mp4', 'mov', 'avi', 'mkv', 'mpeg', 'webm', 'flv', 'wmv', '3gp', 'm4v'
      ],
      extensionDocumentImage: [
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'txt', 'rtf', 'csv',
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'tiff', 'heic', 'heif', 'ico'
      ],
      extensionImageVideoDocumentAudio: [
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'tiff', 'heic', 'heif', 'ico', 'avif',
        'mp4', 'mov', 'avi', 'mkv', 'mpeg', 'webm', 'flv', 'wmv', '3gp', 'm4v',
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'txt', 'rtf', 'csv',
        'mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'wma', 'aiff', 'alac'
      ]
    };

    return extensions[type] || [];
  }

  /**
   * Générer une réponse d'erreur pour extension non valide
   */
  generateErrorResponse(allowedExtensions, extension) {
    const allowedExtensionsString = allowedExtensions.join(', ');
    return {
      fails: true,
      result: `Les fichiers doivent avoir une des extensions suivantes : ${allowedExtensionsString}. Le fichier fourni a l'extension : ${extension}.`
    };
  }

  /**
   * Nettoyer le nom de fichier
   */
  sanitizeFilename(filename) {
    // Supprimer les caractères spéciaux problématiques
    return filename.replace(/[^\x20-\x7E]/g, '');
  }

  /**
   * Upload de fichiers produit avec original et compressé
   */
  async uploadProductFile(filesOriginal, filesCompressed, directory, type, productId) {
    try {
      if (filesOriginal.length !== filesCompressed.length) {
        throw new Error('Le nombre de fichiers originaux et compressés ne correspond pas');
      }

      const allowedExtensions = this.getAllowedExtensions(type);

      // Validation des extensions
      for (const file of filesOriginal) {
        const extension = path.extname(file.originalname).slice(1).toLowerCase();
        if (!allowedExtensions.includes(extension)) {
          return this.generateErrorResponse(allowedExtensions, extension);
        }
      }

      for (const file of filesCompressed) {
        const extension = path.extname(file.originalname).slice(1).toLowerCase();
        if (!allowedExtensions.includes(extension)) {
          return this.generateErrorResponse(allowedExtensions, extension);
        }
      }

      const results = [];

      // Traitement des paires de fichiers
      for (let i = 0; i < filesOriginal.length; i++) {
        const fileOriginal = filesOriginal[i];
        const fileCompressed = filesCompressed[i];

        const result = await this.uploadSingleFile(fileCompressed, directory, type);

        if (result.fails) {
          throw new Error(result.result);
        }

        results.push({
          product_id: productId,
          location: result.result,
          filename: fileOriginal.originalname,
          type: this.getFileType(fileOriginal.originalname),
          is_compressed: result.compressed || false
        });
      }

      return {
        success: true,
        message: 'Tous les fichiers ont été uploadés avec succès',
        data: results
      };

    } catch (error) {
      throw new Error(`Erreur lors de l'upload des fichiers: ${error.message}`);
    }
  }
}

module.exports = FileService;