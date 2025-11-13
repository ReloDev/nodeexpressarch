const db = require('../config/db');
const GeneralHelper = require('./GeneralHelper');

class ModelResourceHelper {
  /**
   * Format a model instance to resource format
   * @param {Object} model 
   * @returns {Object}
   */
  static async formatModelResource(model) {
    if (!model) return null;

    // Get model type from model name
    const modelType = model.constructor.lastname;

    const baseResource = {
      id: model.id,
      reference: model.reference,
      type: modelType
    };

    switch (modelType) {
      case 'User':
        return {
          ...baseResource,
          name: model.lastname,
          email: model.email,
          phone: model.phone,
          is_active: model.is_active
        };

      case 'Shop':
        return {
          ...baseResource,
          name: model.lastname,
          description: model.description,
          logo: model.logo,
          cover_image: model.cover_image,
          is_active: model.is_active
        };

      case 'Story':
        return {
          ...baseResource,
          content: model.content,
          media_url: model.media_url,
          media_type: model.media_type,
          expires_at: model.expires_at
        };

      case 'Product':
        return {
          ...baseResource,
          name: model.lastname,
          description: model.description,
          price: model.price,
          stock: model.stock
        };

      default:
        return baseResource;
    }
  }

  /**
   * Get model instance by type and ID
   * @param {string} modelType 
   * @param {number} modelId 
   * @returns {Promise<Object>}
   */
  static async getModelInstance(modelType, modelId) {
    try {
      const modelName = GeneralHelper.extractModelName(modelType);
      const Model = db[modelName];

      if (!Model) {
        return null;
      }

      const instance = await Model.findByPk(modelId);
      return instance;
    } catch (error) {
      console.error('Error getting model instance:', error);
      return null;
    }
  }

  /**
   * Format model concerned resource
   * @param {string} modelType 
   * @param {number} modelId 
   * @returns {Promise<Object>}
   */
  static async formatModelConcerned(modelType, modelId) {
    if (!modelType || !modelId) {
      return {};
    }

    try {
      const modelInstance = await this.getModelInstance(modelType, modelId);

      if (!modelInstance) {
        return {};
      }

      const modelName = GeneralHelper.extractModelName(modelType);
      const formattedModel = await this.formatModelResource(modelInstance);

      return {
        type: modelName,
        model_concerned: formattedModel
      };
    } catch (error) {
      console.error('Error formatting model concerned:', error);
      return {};
    }
  }
}

module.exports = ModelResourceHelper;