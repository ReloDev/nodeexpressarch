const db = require('../config/db');
const ResponseHelper = require('../helpers/ResponseHelper');
const GetProfileActifHelper = require('../helpers/GetProfileActifHelper');
const GeneralHelper = require('../helpers/GeneralHelper');
const ChatService = require('../services/ChatService');
const FileService = require('../services/FileService');
const EncryptionHelper = require('../helpers/EncryptionHelper');
const ModelResourceHelper = require('../helpers/ModelResourceHelper');

class ChatController {
  constructor() {
    this.chatService = new ChatService();
    this.fileService = new FileService();
  }

  async createChatWithMessage(req, res) {
    const transaction = await db.sequelize.transaction();

    try {
      const { senderReference, receiverReference } = req.params;
      const lang = req.query.lang || 'fr';
      const senderModel = req.query.sm;
      const receiverModel = req.query.rm;
      const storyReference = req.query.sr;
      const model_concerned_type = req.query.act || null;
      const model_concerned_reference = req.query.acr || null;


      // Validation
      if (!senderModel) {
        return ResponseHelper.apiResponse(
          res,
          400,
          {},
          lang === "fr" ? "Veuillez fournir un modèle d'expéditeur." : "Please provide a sender model.",
          false
        );
      }

      if (!receiverModel) {
        return ResponseHelper.apiResponse(
          res,
          400,
          {},
          lang === "fr" ? "Veuillez fournir un modèle de destinataire." : "Please provide a receiver model.",
          false
        );
      }

      // Validate content or files
      /* The above JavaScript code is checking if the request body does not have a "content" property
      and if there are no files attached to the request. If both conditions are met, it returns a
      response with a 400 status code and a message indicating that either content should be
      provided or a file should be attached to proceed with the request. The message is displayed in
      either French or English based on the value of the "lang" variable. */
      if (!req.body.content && (!req.files || req.files.length === 0)) {
        return ResponseHelper.apiResponse(
          res,
          400,
          {},
          lang === "fr"
            ? 'Veuillez renseigner un contenu ou joindre un fichier pour poursuivre votre envoi.'
            : 'Please provide content or attach a file to proceed.',
          false
        );
      }

      // Validate model_concerned
      if ((model_concerned_type && !model_concerned_reference) || (!model_concerned_type && model_concerned_reference)) {
        return ResponseHelper.apiResponse(
          res,
          400,
          {},
          lang === "fr" ? "Vous devez envoyer simultanément 'act' et 'acr' et non l'un à la fois." : "You must send 'act' and 'acr' simultaneously and not one at a time.",
          false
        );
      }

      const model_concerneds = [senderModel, receiverModel];

      let modelconcerned = null;

      if (model_concerned_type && model_concerned_reference) {
        const ModelConcerned = this.chatService.getModelByName(model_concerned_type);
        modelconcerned = await ModelConcerned.findOne({
          where: { reference: model_concerned_reference }
        });

        if (!modelconcerned) {
          return ResponseHelper.apiResponse(
            res,
            400,
            {},
            lang === "fr" ? "Modèle concerné non trouvé." : "Concerned model not found.",
            false
          );
        }

        model_concerneds.push(model_concerned_type);
      }

      // Validate all models exist
      const allModels = GeneralHelper.getAllModels();
      for (const model of model_concerneds) {
        if (!allModels.includes(model)) {
          return ResponseHelper.apiResponse(
            res,
            400,
            {},
            lang === 'fr' ? `Modèle '${model}' invalide` : `Invalid model '${model}'`,
            false
          );
        }
      }

      // Check actors
      const checkActor = await this.chatService.checkActor(
        lang,
        senderReference,
        receiverReference,
        senderModel,
        receiverModel,
        req.userId
      );



      if (checkActor.fail) {
        return ResponseHelper.apiResponse(
          res,
          400,
          {},
          checkActor.message,
          false
        );
      }

      const sender = checkActor.data.sender;
      const receiver = checkActor.data.receiver;

      const senderId = sender.id;

      if (senderId === receiver.id) {
        return ResponseHelper.apiResponse(
          res,
          400,
          {
            sender: req.user,
            receiver: receiver
          },
          lang === "fr" ? 'Vous ne pouvez pas communiquer avec vous-même' : 'You cannot communicate with yourself',
          false
        );
      }

      const receiverId = receiver.id;

      // Check existing chat
      let chat = await this.chatService.checkExistingChat(
        senderId,
        receiverId,
        senderModel,
        receiverModel
      );


      if (!chat) {
        chat = await db.Chat.create({
          sender_id: senderId,
          receiver_id: receiverId,
          is_read: false,
          sender_model: GeneralHelper.getFullModelClass(senderModel),
          receiver_model: GeneralHelper.getFullModelClass(receiverModel)
        }, { transaction });
      }

      if (
        req.user.id !== chat.sender_id &&
        req.user.id !== chat.receiver_id
      ) {
        await transaction.rollback();
        return ResponseHelper.apiResponse(
          res,
          400,
          {
            userid : req.user.id,
            senderid: chat.sender_id,
            receiverid : chat.receiver_id
          },
          lang === "fr"
            ? "Vous n’êtes pas autorisé à intervenir dans cette conversation"
            : "You are not allowed to take part in this conversation",
          false
        );
      }

      // Create message
      const message = await db.ChatMessage.create({
        user_id: req.userId,
        chat_id: chat.id,
        sender_id: senderId,
        receiver_id: receiverId,
        message: EncryptionHelper.encryptString(req.body.content )|| '',
        sender_model: GeneralHelper.getFullModelClass(senderModel),
        receiver_model: GeneralHelper.getFullModelClass(receiverModel),
        is_read: false,
        model_concerned_type: modelconcerned ? GeneralHelper.getFullModelClass(model_concerned_type) : null,
        model_concerned_id: modelconcerned ? modelconcerned.id : null
      }, { transaction });

      // Handle file uploads
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const uploadResult = await this.fileService.uploadFiles(
            file,
            'fichiers/chat',
            'extensionImageVideoDocumentAudio'
          );


          if (uploadResult.fails) {
            await transaction.rollback();
            return ResponseHelper.apiResponse(
              res,
              400,
              {},
              uploadResult.result,
              false
            );
          }

          const filePath = uploadResult.result;
          const extension = file.originalname.split('.').pop();

          await db.ChatMessageFile.create({
            message_id: message.id,
            extension: extension,
            filepath: filePath,
            file_size: file.size
          }, { transaction });
        }
      }

      // Update chat
      chat.last_message = EncryptionHelper.encryptString(req.body.content);
      chat.last_message_id = message.id;
      chat.is_read = false;
      await chat.save({ transaction });

      await transaction.commit();

      // Load message with files
      const messageWithFiles = await db.ChatMessage.findByPk(message.id, {
        include: [
          {
            model: db.ChatMessageFile,
            as: 'files'
          }
        ]
      });

      // Emit Socket.IO event
      const io = req.app.get('io');
      if (io) {
        io.to(`chat_${chat.id}`).emit('new_message', {
          chatId: chat.id,
          message: messageWithFiles,
          receiverId: receiverId
        });

        io.to(`user_${receiverId}`).emit('new_message', {
          chatId: chat.id,
          message: messageWithFiles,
          receiverId: receiverId
        });
      }

      return ResponseHelper.apiResponse(
        res,
        200,
        {
          chat: await this.formatChatResource(chat),
          message: await this.formatMessageResource(messageWithFiles)
        },
        lang === "fr" ? 'Chat créé et message envoyé avec succès' : 'Chat created and message sent successfully',
        true
      );
    } catch (error) {
      await transaction.rollback();
      return ResponseHelper.apiResponse(
        res,
        500,
        {},
        error.message,
        false
      );
    }
  }

  async getModelChat(req, res) {
    try {

      // return ResponseHelper.apiResponse(
      //     res,
      //     404,
      //     {},
      //     lang === "fr" ? "Modèle introuvable." : "Model not found.",
      //     false
      //   );

      const { modelType, modelReference } = req.params;
      const lang = req.query.lang || 'fr';
      const perPage = parseInt(req.query.perPage) || 30;
      const page = parseInt(req.query.page) || 1;

      const models = GeneralHelper.getAllModels();

      if (!models.includes(modelType)) {
        return ResponseHelper.apiResponse(
          res,
          404,
          {},
          lang === "fr" ? `Le modèle ${modelType} spécifié n'existe pas.` : `The model ${modelType} specified does not exist.`,
          false
        );
      }

      const Model = this.chatService.getModelByName(modelType);
      const model = await Model.findOne({
        where: { reference: modelReference }
      });

      if (!model) {
        return ResponseHelper.apiResponse(
          res,
          404,
          {},
          lang === "fr" ? "Modèle introuvable." : "Model not found.",
          false
        );
      }

      const modelId = model.id;
      const modelClassFull = GeneralHelper.getFullModelClass(modelType);

      // Get chats with pagination
      const offset = (page - 1) * perPage;

      const { count, rows: chats } = await db.Chat.findAndCountAll({
        where: db.sequelize.or(
          {
            sender_id: modelId,
            sender_model: modelClassFull
          },
          {
            receiver_id: modelId,
            receiver_model: modelClassFull
          }
        ),
        include: [
          {
            model: db.ChatMessage,
            as: 'messages',
            limit: 1,
            order: [['created_at', 'DESC']],
            separate: true
          }
        ],
        order: [[db.sequelize.literal('(SELECT created_at FROM chat_messages WHERE chat_id = chats.id ORDER BY created_at DESC LIMIT 1)'), 'DESC']],
        limit: perPage,
        offset: offset
      });

      // Calculate unread count and read status for each chat
      for (const chat of chats) {
        const unreadCount = await db.ChatMessage.count({
          where: {
            chat_id: chat.id,
            receiver_id: modelId,
            receiver_model: modelClassFull,
            is_read: false
          }
        });

        chat.dataValues.unread_count = unreadCount;
        chat.dataValues.read = unreadCount === 0;
      }

      const formattedChats = await Promise.all(
        chats.map(chat => this.formatChatResource(chat))
      );

      const pagination = {
        currentPage: page,
        perPage: perPage,
        total: count,
        lastPage: Math.ceil(count / perPage),
        from: offset + 1,
        to: Math.min(offset + perPage, count)
      };

      return ResponseHelper.apiResponse(
        res,
        200,
        ResponseHelper.paginateData(formattedChats, 'chats', pagination),
        lang === "fr" ? 'Chats récupérés avec succès' : 'Chats retrieved successfully',
        true
      );
    } catch (error) {
      return ResponseHelper.apiResponse(
        res,
        500,
        {},
        error.message,
        false
      );
    }
  }

  async getChatMessages(req, res) {
    try {
      const { chatReference } = req.params;
      const lang = req.query.lang || 'fr';
      const perPage = parseInt(req.query.perPage) || 15;
      const page = parseInt(req.query.page) || 1;

      const profileActif = await GetProfileActifHelper.getProfileActif(req.user);
      console.log(profileActif);
      

      // return ResponseHelper.apiResponse(
      //     res,
      //     404,
      //     {profileActif},
      //     lang === "fr" ? 'Chat introuvable' : 'Chat not found',
      //     false
      //   );

      const modelClass = profileActif.model_type;
      const modelReference = profileActif.model_id;

      const chat = await db.Chat.findOne({
        where: { reference: chatReference }
      });

      if (!chat) {
        return ResponseHelper.apiResponse(
          res,
          404,
          {},
          lang === "fr" ? 'Chat introuvable' : 'Chat not found',
          false
        );
      }


      // Check access and mark as read
      if (modelClass === chat.sender_model && modelReference === chat.sender_id) {
        await db.ChatMessage.update(
          { is_read: true },
          {
            where: {
              chat_id: chat.id,
              receiver_id: modelReference,
              is_read: false
            }
          }
        );
      } else if (modelClass === chat.receiver_model && modelReference === chat.receiver_id) {
        await db.ChatMessage.update(
          { is_read: true },
          {
            where: {
              chat_id: chat.id,
              sender_id: modelReference,
              is_read: false
            }
          }
        );
      } else {
        return ResponseHelper.apiResponse(
          res,
          403,
          {},
          lang === "fr" ? 'Accès non autorisé' : 'Unauthorized access',
          false
        );
      }

      const offset = (page - 1) * perPage;

      const { count, rows: messages } = await db.ChatMessage.findAndCountAll({
        where: { chat_id: chat.id },
        include: [
          {
            model: db.ChatMessageFile,
            as: 'files'
          }
        ],
        order: [['created_at', 'DESC']],
        limit: perPage,
        offset: offset
      });

      const formattedMessages = await Promise.all(
        messages.map(msg => this.formatMessageResource(msg))
      );

      const pagination = {
        currentPage: page,
        perPage: perPage,
        total: count,
        lastPage: Math.ceil(count / perPage),
        from: offset + 1,
        to: Math.min(offset + perPage, count)
      };

      return ResponseHelper.apiResponse(
        res,
        200,
        ResponseHelper.paginateData(formattedMessages, 'messages', pagination),
        lang === "fr" ? 'Messages récupérés avec succès' : 'Messages retrieved successfully',
        true
      );
    } catch (error) {
      return ResponseHelper.apiResponse(
        res,
        500,
        {},
        error.message,
        false
      );
    }
  }

  // Format chat resource (similar to Laravel ChatResource)
  async formatChatResource(chat) {
    // Get last message
    const lastMessage = await db.ChatMessage.findByPk(chat.last_message_id, {
      include: [
        {
          model: db.ChatMessageFile,
          as: 'files'
        }
      ]
    });

    // Get sender and receiver
    const senderModelName = GeneralHelper.extractModelName(chat.sender_model);
    const receiverModelName = GeneralHelper.extractModelName(chat.receiver_model);

    const SenderModel = this.chatService.getModelByName(senderModelName);
    const ReceiverModel = this.chatService.getModelByName(receiverModelName);

    const sender = await SenderModel.findByPk(chat.sender_id);
    const receiver = await ReceiverModel.findByPk(chat.receiver_id);

    return {
      uuid: chat.reference,
      last_message: lastMessage ? await this.formatMessageResource(lastMessage) : null,
      read: chat.dataValues?.read !== undefined ? chat.dataValues.read : chat.is_read,
      send_at: chat.created_at,
      last_updated_at: lastMessage ? lastMessage.updated_at : null,
      unread_count: chat.dataValues?.unread_count || 0,
      sender: sender ? await ModelResourceHelper.formatModelResource(sender) : null,
      receiver: receiver ? await ModelResourceHelper.formatModelResource(receiver) : null
    };
  }

  // Format message resource (similar to Laravel ChatMessageResource)
  async formatMessageResource(message) {
    // Get sender and receiver
    const senderModelName = GeneralHelper.extractModelName(message.sender_model);
    const receiverModelName = GeneralHelper.extractModelName(message.receiver_model);

    const SenderModel = this.chatService.getModelByName(senderModelName);
    const ReceiverModel = this.chatService.getModelByName(receiverModelName);

    const sender = await SenderModel.findByPk(message.sender_id);
    const receiver = await ReceiverModel.findByPk(message.receiver_id);

    // Format files
    const files = message.files ? message.files.map(file => ({
      uuid: file.reference,
      filepath: file.filepath,
      extension: file.extension,
      file_size: file.file_size,
      url: file.filepath,
    })) : [];

    // Format model_concerned
    const modelConcerned = await ModelResourceHelper.formatModelConcerned(
      message.model_concerned_type,
      message.model_concerned_id
    );

    return {
      uuid: message.reference,
      message: EncryptionHelper.decryptString(message.message),
      sender: sender ? await ModelResourceHelper.formatModelResource(sender) : null,
      receiver: receiver ? await ModelResourceHelper.formatModelResource(receiver) : null,
      read: message.is_read,
      files: files,
      send_at: message.created_at,
      model_concerned: modelConcerned
    };
  }
}

module.exports = new ChatController();