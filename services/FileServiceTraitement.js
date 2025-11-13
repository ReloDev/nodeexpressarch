const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execPromise = promisify(exec);

class FileServiceTraitement {
  constructor() {
    this.tempDir = path.join(__dirname, 'temp');
    this.uploadDir = path.join(__dirname, 'uploads');
    this.compressedDir = path.join(__dirname, 'compressed');
    
    this.ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
    
    this.createDirectoryIfNotExists(this.tempDir);
    this.createDirectoryIfNotExists(this.uploadDir);
    this.createDirectoryIfNotExists(this.compressedDir);
  }

  /**
   * Point d'entrée principal pour récupérer le fichier
   */
  static async getFile(file, req = null) {
    const service = new FileServiceTraitement();

    // Cas 1: Si c'est déjà un fichier simple (image), retourner directement
    if (file && file.buffer && !req) {
      return file;
    }

    // Cas 2: Si on a des segments metadata dans la requête (chunks vidéo)
    if (req && req.body && req.body.segmentsMetadata) {
      return await service.processVideoChunksFromRequest(req);
    }

    // Cas 3: Si c'est un tableau de segments avec fichiers
    if (Array.isArray(file) && file.length > 0 && file[0].id && file[0].file && file[0].index !== undefined) {
      return await service.processVideoChunks(file);
    }

    // Cas 4: Si c'est null ou vide, et qu'on a des segments dans la requête
    if ((!file || file.length === 0) && req && req.body && req.body.segmentsMetadata) {
      return await service.processVideoChunksFromRequest(req);
    }

    // Cas par défaut: retourner tel quel
    return file;
  }

  /**
   * Traite les chunks vidéo depuis la requête Express
   */
  async processVideoChunksFromRequest(req) {
    try {
      const segmentsMetadata = JSON.parse(req.body.segmentsMetadata);
      const totalSegments = parseInt(req.body.totalSegments);

      if (!segmentsMetadata || segmentsMetadata.length !== totalSegments) {
        throw new Error('Métadonnées de segments invalides');
      }

      const uploadId = segmentsMetadata[0].id;
      console.log(`Traitement de ${totalSegments} chunks pour uploadId: ${uploadId}`);

      // Récupérer les fichiers depuis la requête
      const chunks = [];
      for (const metadata of segmentsMetadata) {
        const fileKey = metadata.fileKey;
        const file = req.files ? req.files.find(f => f.fieldname === fileKey) : null;

        if (!file) {
          throw new Error(`Fichier manquant pour la clé: ${fileKey}`);
        }

        chunks.push({
          id: parseInt(metadata.id),
          index: metadata.index,
          file: file
        });
      }

      return await this.processVideoChunks(chunks, totalSegments);

    } catch (error) {
      console.error('Erreur lors du traitement des chunks depuis la requête:', error.message);
      throw error;
    }
  }

  /**
   * Traite un tableau de chunks vidéo et retourne un objet fichier final
   */
  async processVideoChunks(chunks, totalSegments = null) {
    try {
      const uploadId = chunks[0].id;
      const total = totalSegments || chunks[0].totalSegments || chunks.length;

      console.log(`Traitement de ${total} chunks pour uploadId: ${uploadId}`);

      // Vérifier qu'on a bien tous les chunks
      if (chunks.length !== total) {
        throw new Error(`Nombre de chunks incorrect. Attendu: ${total}, Reçu: ${chunks.length}`);
      }

      // Créer le dossier temporaire
      const tempDir = path.join(this.tempDir, uploadId.toString());
      this.createDirectoryIfNotExists(tempDir);

      // Sauvegarder tous les chunks dans l'ordre
      await this.saveChunks(chunks, tempDir);

      // Assembler les chunks
      const assembledFile = await this.assembleChunks(tempDir, uploadId, total);

      // Compresser le fichier assemblé
      const compressedFile = await this.compressVideo(assembledFile, uploadId);

      // Nettoyer les fichiers temporaires
      await this.cleanup(tempDir);

      // Retourner un objet similaire à multer
      const finalFile = {
        fieldname: 'file',
        originalname: `video_${uploadId}.mp4`,
        encoding: '7bit',
        mimetype: 'video/mp4',
        path: compressedFile,
        size: fs.statSync(compressedFile).size,
        buffer: null // Le fichier est sur le disque
      };

      console.log(`Fichier final créé: ${finalFile.originalname} - Taille: ${finalFile.size}`);

      return finalFile;

    } catch (error) {
      console.error('Erreur lors du traitement des chunks:', error.message);
      throw error;
    }
  }

  /**
   * Sauvegarde tous les chunks dans le bon ordre
   */
  async saveChunks(chunks, tempDir) {
    // Trier les chunks par index
    chunks.sort((a, b) => a.index - b.index);

    for (const chunk of chunks) {
      const chunkFile = chunk.file;
      const chunkIndex = chunk.index;
      const chunkPath = path.join(tempDir, `chunk_${chunkIndex}.tmp`);

      // Écrire le chunk sur le disque
      if (chunkFile.buffer) {
        fs.writeFileSync(chunkPath, chunkFile.buffer);
      } else if (chunkFile.path) {
        fs.copyFileSync(chunkFile.path, chunkPath);
      } else {
        throw new Error(`Impossible de sauvegarder le chunk ${chunkIndex}`);
      }

      console.log(`Chunk ${chunkIndex} sauvegardé`);
    }
  }

  /**
   * Assemble tous les chunks en un seul fichier
   */
  async assembleChunks(tempDir, uploadId, totalChunks) {
    const assembledPath = path.join(this.uploadDir, `assembled_${uploadId}.mp4`);

    const writeStream = fs.createWriteStream(assembledPath);

    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(tempDir, `chunk_${i}.tmp`);

      if (!fs.existsSync(chunkPath)) {
        throw new Error(`Chunk ${i} manquant`);
      }

      const chunkData = fs.readFileSync(chunkPath);
      writeStream.write(chunkData);

      console.log(`Chunk ${i} assemblé`);
    }

    writeStream.end();

    // Attendre que l'écriture soit terminée
    await new Promise((resolve, reject) => {
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    });

    console.log(`Assemblage terminé: ${assembledPath}`);
    return assembledPath;
  }

  /**
   * Compresse la vidéo assemblée avec FFmpeg
   */
  async compressVideo(inputPath, uploadId) {
    const outputPath = path.join(this.compressedDir, `compressed_${uploadId}.mp4`);

    try {
      // Vérifier si FFmpeg est disponible
      await execPromise(`${this.ffmpeg} -version`);
    } catch (error) {
      console.warn('FFmpeg non trouvé, retour du fichier non compressé');
      return inputPath;
    }

    const cmd = `${this.ffmpeg} -i "${inputPath}" -c:v libx264 -preset medium -crf 23 -c:a aac -b:a 128k -movflags +faststart -y "${outputPath}"`;

    console.log('Début compression avec FFmpeg');

    try {
      const { stdout, stderr } = await execPromise(cmd);

      if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
        console.warn('Compression échouée, retour du fichier original');
        return inputPath;
      }

      const originalSize = fs.statSync(inputPath).size;
      const compressedSize = fs.statSync(outputPath).size;
      const compressionRatio = ((1 - compressedSize / originalSize) * 100).toFixed(2);

      console.log(`Compression réussie: ${compressionRatio}% de réduction`);

      return outputPath;

    } catch (error) {
      console.warn('Compression échouée, retour du fichier original:', error.message);
      return inputPath;
    }
  }

  /**
   * Nettoie les fichiers temporaires
   */
  async cleanup(tempDir) {
    try {
      if (fs.existsSync(tempDir)) {
        const files = fs.readdirSync(tempDir);
        for (const file of files) {
          fs.unlinkSync(path.join(tempDir, file));
        }
        fs.rmdirSync(tempDir);
      }

      console.log('Nettoyage terminé');

    } catch (error) {
      console.warn('Erreur lors du nettoyage:', error.message);
    }
  }

  /**
   * Crée un dossier s'il n'existe pas
   */
  createDirectoryIfNotExists(dir) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

module.exports = FileServiceTraitement;