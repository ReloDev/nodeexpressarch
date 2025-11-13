const crypto = require('crypto');

class EncryptionHelper {
  constructor() {
    // Extract the base64 key from Laravel format
    const laravelKey = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET;
    
    if (laravelKey.startsWith('base64:')) {
      this.key = Buffer.from(laravelKey.substring(7), 'base64');
    } else {
      // If not base64, create a hash from the string
      this.key = crypto.createHash('sha256').update(laravelKey).digest();
    }
  }

  /**
   * Encrypt a message (Laravel Crypt compatible)
   * @param {string} message 
   * @returns {string}
   */
  encryptString(message) {
    if (!message) return '';

    try {
      const algorithm = 'aes-256-cbc';
      const iv = crypto.randomBytes(16);

      const cipher = crypto.createCipheriv(algorithm, this.key, iv);
      let encrypted = cipher.update(message, 'utf8', 'base64');
      encrypted += cipher.final('base64');

      // Laravel format: base64(iv):base64(encrypted)
      const payload = {
        iv: iv.toString('base64'),
        value: encrypted,
        mac: this.hash(iv.toString('base64'), encrypted)
      };
      
      return Buffer.from(JSON.stringify(payload)).toString('base64');
    } catch (error) {
      console.error('Encryption error:', error);
      return message;
    }
  }

  /**
   * Decrypt a message (Laravel Crypt compatible)
   * @param {string} encrypted 
   * @returns {string}
   */
  decryptString(encrypted) {
    if (!encrypted) return '';
    
    try {
      // Decode the base64 Laravel payload
      const payload = JSON.parse(Buffer.from(encrypted, 'base64').toString('utf8'));
      
      if (!payload.iv || !payload.value) {
        return encrypted;
      }

      // Verify MAC
      const calculatedMac = this.hash(payload.iv, payload.value);
      if (calculatedMac !== payload.mac) {
        console.error('MAC verification failed');
        return encrypted;
      }

      const algorithm = 'aes-256-cbc';
      const iv = Buffer.from(payload.iv, 'base64');
      const encryptedText = payload.value;
      
      const decipher = crypto.createDecipheriv(algorithm, this.key, iv);
      let decrypted = decipher.update(encryptedText, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      // Return original if decryption fails
      return encrypted;
    }
  }

  /**
   * Create HMAC hash for MAC verification (Laravel compatible)
   * @param {string} iv 
   * @param {string} value 
   * @returns {string}
   */
  hash(iv, value) {
    const data = `${iv}${value}`;
    return crypto
      .createHmac('sha256', this.key)
      .update(data)
      .digest('hex');
  }

  /**
   * Simple encryption for backward compatibility
   * @param {string} message 
   * @returns {string}
   */
  simpleEncrypt(message) {
    if (!message) return '';
    
    try {
      const algorithm = 'aes-256-cbc';
      const iv = crypto.randomBytes(16);
      
      const cipher = crypto.createCipheriv(algorithm, this.key, iv);
      let encrypted = cipher.update(message, 'utf8', 'base64');
      encrypted += cipher.final('base64');
      
      return `${iv.toString('base64')}:${encrypted}`;
    } catch (error) {
      console.error('Simple encryption error:', error);
      return message;
    }
  }

  /**
   * Simple decryption for backward compatibility
   * @param {string} encrypted 
   * @returns {string}
   */
  simpleDecrypt(encrypted) {
    if (!encrypted || !encrypted.includes(':')) {
      // Try Laravel format first
      return this.decryptString(encrypted);
    }
    
    try {
      const [ivBase64, encryptedText] = encrypted.split(':');
      const algorithm = 'aes-256-cbc';
      const iv = Buffer.from(ivBase64, 'base64');
      
      const decipher = crypto.createDecipheriv(algorithm, this.key, iv);
      let decrypted = decipher.update(encryptedText, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      // Try Laravel format
      return this.decryptString(encrypted);
    }
  }
}

module.exports = new EncryptionHelper();