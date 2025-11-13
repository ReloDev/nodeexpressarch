const db = require('../config/db');
const GeneralHelper = require('../helpers/GeneralHelper');

class ChatService {
  constructor() {
    // You can initialize any dependencies here
  }

  async checkActor(lang, senderReference, receiverReference, senderModel, receiverModel, userId) {
    try {
      const models = GeneralHelper.getAllModels();

      if (!models.includes(senderModel)) {
        return {
          fail: true,
          message: lang === "fr" 
            ? `Le modèle de l'expéditeur ${senderModel} spécifié n'existe pas.` 
            : `The model of sender ${senderModel} specified does not exist.`
        };
      }

      if (!models.includes(receiverModel)) {
        return {
          fail: true,
          message: lang === "fr" 
            ? `Le modèle du destinataire ${receiverModel} spécifié n'existe pas.` 
            : `The model of receiver ${receiverModel} specified does not exist.`
        };
      }

      // Dynamically load the models
      const SenderModel = this.getModelByName(senderModel);

      const ReceiverModel = this.getModelByName(receiverModel);

     

      const sender = await SenderModel.findOne({ 
        where: { reference: senderReference } ,
        logging: console.log
      });

      const receiver = await ReceiverModel.findOne({ 
        where: { reference: receiverReference } ,
        logging: console.log
      });

console.log({
  sender: sender,
  receiver: receiver
});


      if (!receiver) {
        return {
          fail: true,
          message: lang === "fr" 
            ? `Le destinataire ${receiverModel} non trouvé.` 
            : `Receiver ${receiverModel} not found.`
        };
      }

      if (!sender) {
        return {
          fail: true,
          message: lang === "fr" 
            ? `L'expéditeur ${senderModel} non trouvé.` 
            : `Sender ${senderModel} not found.`
        };
      }


      // Additional validation for Shop model
      if (senderModel === "Shop") {
        const canChat = await this.canChatWithCustomer(userId, sender);
        if (!canChat) {
          return {
            fail: true,
            message: lang === "fr" 
              ? "Vous n'êtes pas le propriétaire de cette boutique ou vous ne disposez pas des droits suffisants pour communiquer avec les clients de cette boutique." 
              : "You are not the owner of this store or you do not have the necessary rights to communicate with the customers of this store."
          };
        }
      }

      return {
        fail: false,
        data: {
          sender: sender,
          receiver: receiver
        }
      };
    } catch (error) {
      return {
        fail: true,
        message: error.message
      };
    }
  }

  async checkExistingChat(senderId, receiverId, senderModel, receiverModel) {
    try {
      const senderModelFull = GeneralHelper.getFullModelClass(senderModel);
      const receiverModelFull = GeneralHelper.getFullModelClass(receiverModel);

      //  return {
      //   fail: false,
      //   data: {
      //     senderId: senderId,
      //     receiverId: receiverId,
      //     senderModel: senderModel,
      //     receiverModel: receiverModel
      //   }
      // };

      const existingChat = await db.Chat.findOne({
        where: db.sequelize.or(
          {
            sender_id: senderId,
            receiver_id: receiverId,
            sender_model: senderModelFull,
            receiver_model: receiverModelFull
          },
          {
            sender_id: receiverId,
            receiver_id: senderId,
            sender_model: receiverModelFull,
            receiver_model: senderModelFull
          }
        )
      });

      return existingChat;
    } catch (error) {
      throw error;
    }
  }

  getModelByName(modelName) {
    // Map model names to Sequelize models
    const modelMap = {
      'User': db.User,
      'Shop': db.Shop,
      'Vendor': db.User, // Fallback if Vendor table doesn't exist
      'Customer': db.User,
      'Admin': db.User,
      'Story': db.Story,
      'Product': db.Product
    };

    return modelMap[modelName] || db.User;
  }

  async canChatWithCustomer(userId, shop) {
    try {
      // Check if user is the shop owner
      if (shop.user_id && shop.user_id === userId) {
        return true;
      }

      // Add additional logic here for checking shop permissions
      // For example, checking if user is a shop employee with chat permissions
      
      return false;
    } catch (error) {
      return false;
    }
  }
}

module.exports = ChatService;