// swagger.js - Configuration Swagger pour l'API Chat
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Chat Real-time API',
      version: '1.0.0',
      description: 'API REST et Socket.IO pour un système de chat en temps réel compatible avec Laravel',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Serveur de développement'
      },
      {
        url: 'https://api.yourapp.com',
        description: 'Serveur de production'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT généré par Laravel. Format: Bearer {token}'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            reference: { type: 'string', example: 'user-ref-123' },
            type: { type: 'string', example: 'User' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', example: 'john@example.com' },
            phone: { type: 'string', example: '+22912345678' },
            is_active: { type: 'boolean', example: true }
          }
        },
        Shop: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 2 },
            reference: { type: 'string', example: 'shop-ref-456' },
            type: { type: 'string', example: 'Shop' },
            name: { type: 'string', example: 'Ma Boutique' },
            description: { type: 'string', example: 'Description de la boutique' },
            logo: { type: 'string', example: 'uploads/logos/shop.jpg' },
            is_active: { type: 'boolean', example: true }
          }
        },
        ChatFile: {
          type: 'object',
          properties: {
            uuid: { type: 'string', example: 'file-uuid-123' },
            filepath: { type: 'string', example: 'fichiers/chat/uuid.jpg' },
            extension: { type: 'string', example: 'jpg' },
            file_size: { type: 'integer', example: 1024567 },
            url: { type: 'string', example: 'http://localhost:3000/uploads/fichiers/chat/uuid.jpg' },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        ChatMessage: {
          type: 'object',
          properties: {
            uuid: { type: 'string', example: 'message-uuid-123' },
            message: { type: 'string', example: 'Message décrypté' },
            sender: { $ref: '#/components/schemas/User' },
            receiver: { $ref: '#/components/schemas/Shop' },
            read: { type: 'boolean', example: false },
            files: {
              type: 'array',
              items: { $ref: '#/components/schemas/ChatFile' }
            },
            send_at: { type: 'string', format: 'date-time' },
            model_concerned: { type: 'object' }
          }
        },
        Chat: {
          type: 'object',
          properties: {
            uuid: { type: 'string', example: 'chat-uuid-123' },
            last_message: { $ref: '#/components/schemas/ChatMessage' },
            read: { type: 'boolean', example: false },
            send_at: { type: 'string', format: 'date-time' },
            last_updated_at: { type: 'string', format: 'date-time' },
            unread_count: { type: 'integer', example: 3 },
            sender: { $ref: '#/components/schemas/User' },
            receiver: { $ref: '#/components/schemas/Shop' }
          }
        },
        Pagination: {
          type: 'object',
          properties: {
            current_page: { type: 'integer', example: 1 },
            per_page: { type: 'integer', example: 30 },
            total: { type: 'integer', example: 45 },
            last_page: { type: 'integer', example: 2 },
            from: { type: 'integer', example: 1 },
            to: { type: 'integer', example: 30 }
          }
        },
        ApiResponse: {
          type: 'object',
          properties: {
            status_code: { type: 'integer', example: 200 },
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Opération réussie' },
            data: { type: 'object' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            status_code: { type: 'integer', example: 400 },
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Message d\'erreur' },
            data: { type: 'object' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./routes/*.js', './swagger.js']
};

const swaggerSpec = swaggerJsdoc(options);

/**
 * @swagger
 * tags:
 *   - name: Chat
 *     description: Gestion des chats et messages
 *   - name: Socket.IO
 *     description: Événements temps réel
 */

/**
 * @swagger
 * /api/chats/{senderReference}/{receiverReference}:
 *   post:
 *     summary: Créer un chat et envoyer un message
 *     description: |
 *       Crée un nouveau chat (ou utilise un existant) et envoie un message.
 *       
 *       **Types de messages supportés:**
 *       - Message texte simple
 *       - Message avec fichiers (images, vidéos, documents, audio)
 *       - Message avec modèle concerné (Story, Product, etc.)
 *       
 *       **Extensions fichiers autorisées:**
 *       - Images: jpg, jpeg, png, gif, webp, svg
 *       - Vidéos: mp4, avi, mov, wmv, flv, webm
 *       - Documents: pdf, doc, docx, xls, xlsx, ppt, pptx, txt
 *       - Audio: mp3, wav, ogg, aac, m4a
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: senderReference
 *         required: true
 *         schema:
 *           type: string
 *         description: Référence unique de l'expéditeur
 *         example: user-ref-123
 *       - in: path
 *         name: receiverReference
 *         required: true
 *         schema:
 *           type: string
 *         description: Référence unique du destinataire
 *         example: shop-ref-456
 *       - in: query
 *         name: sm
 *         required: true
 *         schema:
 *           type: string
 *           enum: [User, Shop, Vendor, Customer, Admin]
 *         description: Type de modèle de l'expéditeur (Sender Model)
 *         example: User
 *       - in: query
 *         name: rm
 *         required: true
 *         schema:
 *           type: string
 *           enum: [User, Shop, Vendor, Customer, Admin]
 *         description: Type de modèle du destinataire (Receiver Model)
 *         example: Shop
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *           enum: [fr, en]
 *           default: fr
 *         description: Langue des messages de réponse
 *       - in: query
 *         name: act
 *         schema:
 *           type: string
 *           enum: [Story, Product, User, Shop]
 *         description: Type du modèle concerné (optionnel)
 *       - in: query
 *         name: acr
 *         schema:
 *           type: string
 *         description: Référence du modèle concerné (optionnel)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               content:
 *                 type: string
 *                 description: Contenu du message (optionnel si fichiers présents)
 *                 example: Bonjour, je suis intéressé par vos produits
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Fichiers à joindre (max 10 fichiers, 10MB par fichier)
 *     responses:
 *       200:
 *         description: Chat créé et message envoyé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         chat:
 *                           $ref: '#/components/schemas/Chat'
 *                         message:
 *                           $ref: '#/components/schemas/ChatMessage'
 *             example:
 *               status_code: 200
 *               success: true
 *               message: Chat créé et message envoyé avec succès
 *               data:
 *                 chat:
 *                   uuid: chat-uuid-abc123
 *                   last_message:
 *                     uuid: message-uuid-xyz789
 *                     message: Bonjour, je suis intéressé par vos produits
 *                     read: false
 *                   unread_count: 1
 *                 message:
 *                   uuid: message-uuid-xyz789
 *                   message: Bonjour, je suis intéressé par vos produits
 *                   files: []
 *       400:
 *         description: Erreur de validation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               missing_model:
 *                 value:
 *                   status_code: 400
 *                   success: false
 *                   message: Veuillez fournir un modèle d'expéditeur
 *                   data: {}
 *               no_content:
 *                 value:
 *                   status_code: 400
 *                   success: false
 *                   message: Veuillez renseigner un contenu ou joindre un fichier
 *                   data: {}
 *               sender_not_found:
 *                 value:
 *                   status_code: 400
 *                   success: false
 *                   message: L'expéditeur User non trouvé
 *                   data: {}
 *               file_too_large:
 *                 value:
 *                   status_code: 400
 *                   success: false
 *                   message: Le fichier ne doit pas dépasser 10 Mo
 *                   data: {}
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               status_code: 401
 *               success: false
 *               message: Token non fourni
 *               data: {}
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/chats/model-chats/{modelType}/{modelReference}:
 *   get:
 *     summary: Récupérer les chats d'un modèle
 *     description: |
 *       Retourne la liste paginée de tous les chats pour un modèle spécifique.
 *       
 *       **Informations retournées:**
 *       - Liste des chats triés par dernier message
 *       - Dernier message de chaque chat (décrypté)
 *       - Compteur de messages non lus
 *       - Informations sur l'expéditeur et le destinataire
 *       - Pagination complète
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: modelType
 *         required: true
 *         schema:
 *           type: string
 *           enum: [User, Shop, Vendor, Customer, Admin]
 *         description: Type du modèle
 *         example: User
 *       - in: path
 *         name: modelReference
 *         required: true
 *         schema:
 *           type: string
 *         description: Référence unique du modèle
 *         example: user-ref-123
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *           enum: [fr, en]
 *           default: fr
 *         description: Langue des messages de réponse
 *       - in: query
 *         name: perPage
 *         schema:
 *           type: integer
 *           default: 30
 *           minimum: 1
 *           maximum: 100
 *         description: Nombre de chats par page
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Numéro de la page
 *     responses:
 *       200:
 *         description: Chats récupérés avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         chats:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Chat'
 *                         pagination:
 *                           $ref: '#/components/schemas/Pagination'
 *             example:
 *               status_code: 200
 *               success: true
 *               message: Chats récupérés avec succès
 *               data:
 *                 chats:
 *                   - uuid: chat-uuid-1
 *                     last_message:
 *                       uuid: message-uuid-1
 *                       message: Dernier message décrypté
 *                       read: false
 *                     unread_count: 3
 *                     sender:
 *                       id: 1
 *                       reference: user-ref-123
 *                       type: User
 *                       name: John Doe
 *                     receiver:
 *                       id: 2
 *                       reference: shop-ref-456
 *                       type: Shop
 *                       name: Ma Boutique
 *                 pagination:
 *                   current_page: 1
 *                   per_page: 30
 *                   total: 45
 *                   last_page: 2
 *                   from: 1
 *                   to: 30
 *       404:
 *         description: Modèle non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               status_code: 404
 *               success: false
 *               message: Le modèle User spécifié n'existe pas
 *               data: {}
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/chats/messages/{chatReference}:
 *   get:
 *     summary: Récupérer les messages d'un chat
 *     description: |
 *       Retourne la liste paginée des messages d'un chat spécifique.
 *       
 *       **Fonctionnalités:**
 *       - Messages décryptés automatiquement
 *       - Marquage automatique comme "lu" pour le destinataire
 *       - Fichiers joints inclus avec URLs complètes
 *       - Informations sur le modèle concerné (si présent)
 *       - Tri chronologique inverse (plus récents en premier)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chatReference
 *         required: true
 *         schema:
 *           type: string
 *         description: Référence unique du chat
 *         example: chat-uuid-abc123
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *           enum: [fr, en]
 *           default: fr
 *         description: Langue des messages de réponse
 *       - in: query
 *         name: perPage
 *         schema:
 *           type: integer
 *           default: 15
 *           minimum: 1
 *           maximum: 100
 *         description: Nombre de messages par page
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Numéro de la page
 *     responses:
 *       200:
 *         description: Messages récupérés avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         messages:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/ChatMessage'
 *                         pagination:
 *                           $ref: '#/components/schemas/Pagination'
 *             example:
 *               status_code: 200
 *               success: true
 *               message: Messages récupérés avec succès
 *               data:
 *                 messages:
 *                   - uuid: message-uuid-1
 *                     message: Bonjour, comment puis-je vous aider?
 *                     sender:
 *                       id: 2
 *                       reference: shop-ref-456
 *                       type: Shop
 *                       name: Ma Boutique
 *                     receiver:
 *                       id: 1
 *                       reference: user-ref-123
 *                       type: User
 *                       name: John Doe
 *                     read: true
 *                     files:
 *                       - uuid: file-uuid-1
 *                         filepath: fichiers/chat/abc123.jpg
 *                         extension: jpg
 *                         file_size: 1024567
 *                         url: http://localhost:3000/uploads/fichiers/chat/abc123.jpg
 *                     send_at: '2025-10-22T10:30:00.000Z'
 *                 pagination:
 *                   current_page: 1
 *                   per_page: 15
 *                   total: 50
 *                   last_page: 4
 *                   from: 1
 *                   to: 15
 *       403:
 *         description: Accès non autorisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               status_code: 403
 *               success: false
 *               message: Accès non autorisé
 *               data: {}
 *       404:
 *         description: Chat non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               status_code: 404
 *               success: false
 *               message: Chat introuvable
 *               data: {}
 */

/**
 * @swagger
 * /socket.io:
 *   get:
 *     summary: Connexion Socket.IO
 *     description: |
 *       WebSocket pour la communication en temps réel.
 *       
 *       **Événements Client → Serveur:**
 *       - `join_chat(chatId)` - Rejoindre un chat
 *       - `leave_chat(chatId)` - Quitter un chat
 *       - `typing({chatId, isTyping})` - Indicateur de frappe
 *       
 *       **Événements Serveur → Client:**
 *       - `new_message(data)` - Nouveau message reçu
 *       - `user_typing(data)` - Utilisateur en train de taper
 *       - `error(error)` - Erreur
 *       
 *       **Exemple de connexion (JavaScript):**
 *       ```javascript
 *       const socket = io('http://localhost:3000', {
 *         auth: { token: 'YOUR_JWT_TOKEN' }
 *       });
 *       
 *       socket.on('connect', () => {
 *         console.log('Connecté:', socket.id);
 *         socket.emit('join_chat', 1);
 *       });
 *       
 *       socket.on('new_message', (data) => {
 *         console.log('Nouveau message:', data);
 *       });
 *       ```
 *     tags: [Socket.IO]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       101:
 *         description: Connexion WebSocket établie
 *       401:
 *         description: Authentication error
 */

const setupSwagger = (app) => {
  // Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Chat API Documentation',
    customfavIcon: '/favicon.ico'
  }));

  // JSON endpoint
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  console.log('📚 Swagger documentation available at http://localhost:3000/api-docs');
};

module.exports = { setupSwagger, swaggerSpec };