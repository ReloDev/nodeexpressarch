class GeneralHelper {
  static getAllModels() {
    // Return the list of available models that can be used in chat
    // This should match your Laravel application's available models
    return [
      'User',
      'Shop',
      'Vendor',
      'Customer',
      'Admin'
      // Add other models as needed
    ];
  }

  static getFullModelClass(modelName) {
    return `App\\Models\\${modelName}`;
  }

  static extractModelName(fullClassName) {
    // Extract "Shop" from "App\Models\Shop"
    const parts = fullClassName.split('\\');
    return parts[parts.length - 1];
  }

  static validateFileExtension(extension, allowedTypes = 'all') {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
    const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'];
    const documentExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'];
    const audioExtensions = ['mp3', 'wav', 'ogg', 'aac', 'm4a'];

    const ext = extension.toLowerCase();

    if (allowedTypes === 'extensionImageVideoDocumentAudio') {
      return [...imageExtensions, ...videoExtensions, ...documentExtensions, ...audioExtensions].includes(ext);
    }

    return true;
  }
}

module.exports = GeneralHelper;