# Real-time Chat Server with Socket.IO

Un serveur Node.js complet pour un système de chat en temps réel, compatible avec une base de données Laravel existante.

## 🚀 Fonctionnalités

- ✅ API REST compatible avec Laravel
- ✅ Authentification JWT (compatible avec Laravel)
- ✅ Chat en temps réel avec Socket.IO
- ✅ Upload de fichiers multiples
- ✅ Support de plusieurs types de modèles (User, Shop, Vendor, etc.)
- ✅ Chiffrement des messages
- ✅ Pagination des chats et messages
- ✅ Indicateurs de lecture et de frappe

## 📋 Prérequis

- Node.js (v14 ou supérieur)
- MySQL
- Une base de données Laravel existante

## 🔧 Installation

### 1. Cloner le projet

```bash
mkdir realtime-chat
cd realtime-chat
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configuration

Créez un fichier `.env` à la racine du projet :

```bash
# Server Configuration
PORT=3000
NODE_ENV=development
APP_MODE=DEVELOPMENT
CLIENT_URL=http://localhost:8000

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=dbtraderbb
DB_USER=root
DB_PASSWORD=your_password

# JWT Configuration (Use the same secret as Laravel)
JWT_SECRET=base64:gaLPM4BPBN41J3Ttl4wHYB4gHbPqO8Av20wy5FuG9mg=
JWT_ALGORITHM=HS256

# Encryption Key (Same as Laravel APP_KEY)
ENCRYPTION_KEY=base64:gaLPM4BPBN41J3Ttl4wHYB4gHbPqO8Av20wy5FuG9mg=

# File Upload Configuration
MAX_FILE_SIZE=10485760
UPLOAD_PATH=uploads/fichiers/chat
```

### 4. Créer les dossiers nécessaires

```bash
mkdir -p uploads/fichiers/chat
```

### 5. Lancer le serveur

```bash
# Mode développement
npm run dev

# Mode production
npm start
```

## 📡 API Endpoints

### Authentification
Toutes les routes nécessitent un header Authorization avec un JWT valide :
```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Routes disponibles

#### 1. Créer un chat et envoyer un message
```http
POST /api/chats/:senderReference/:receiverReference?sm=User&rm=Shop&lang=fr
Content-Type: multipart/form-data

Body:
- content: "Message texte"
- files: [fichier1, fichier2, ...]
```

#### 2. Récupérer les chats d'un modèle
```http
GET /api/chats/model-chats/:modelType/:modelReference?lang=fr&perPage=30&page=1
```

#### 3. Récupérer les messages d'un chat
```http
GET /api/chats/messages/:chatReference?lang=fr&perPage=15&page=1
```

## 🔌 Socket.IO Events

### Client → Server

```javascript
// Connexion avec authentification
const socket = io('http://localhost:3000', {
  auth: {
    token: 'YOUR_JWT_TOKEN'
  }
});

// Rejoindre un chat
socket.emit('join_chat', chatId);

// Quitter un chat
socket.emit('leave_chat', chatId);

// Indicateur de frappe
socket.emit('typing', { chatId: 123, isTyping: true });
```

### Server → Client

```javascript
// Nouveau message reçu
socket.on('new_message', (data) => {
  console.log('Nouveau message:', data);
  // data: { chatId, message, receiverId }
});

// Utilisateur en train de taper
socket.on('user_typing', (data) => {
  console.log('Utilisateur en train de taper:', data);
  // data: { userId, chatId, isTyping }
});

// Erreur
socket.on('error', (error) => {
  console.error('Erreur:', error);
});
```

## 📊 Format des réponses JSON

### ChatResource
```json
{
  "status_code": 200,
  "success": true,
  "message": "Chats récupérés avec succès",
  "data": {
    "chats": [
      {
        "uuid": "chat-uuid",
        "last_message": {
          "uuid": "message-uuid",
          "message": "Message décrypté",
          "sender": {...},
          "receiver": {...},
          "read": false,
          "files": [...],
          "send_at": "2025-01-21T10:30:00.000Z",
          "model_concerned": {}
        },
        "read": false,
        "send_at": "2025-01-21T10:30:00.000Z",
        "last_updated_at": "2025-01-21T10:30:00.000Z",
        "unread_count": 3,
        "sender": {...},
        "receiver": {...}
      }
    ],
    "pagination": {
      "current_page": 1,
      "per_page": 30,
      "total": 45,
      "last_page": 2,
      "from": 1,
      "to": 30
    }
  }
}
```

### ChatMessageResource
```json
{
  "uuid": "message-uuid",
  "message": "Message décrypté",
  "sender": {
    "id": 1,
    "reference": "user-ref",
    "name": "John Doe",
    "type": "User"
  },
  "receiver": {
    "id": 2,
    "reference": "shop-ref",
    "name": "Ma Boutique",
    "type": "Shop"
  },
  "read": false,
  "files": [
    {
      "uuid": "file-uuid",
      "filepath": "fichiers/chat/uuid.jpg",
      "extension": "jpg",
      "file_size": 1024567,
      "url": "http://localhost:3000/uploads/fichiers/chat/uuid.jpg"
    }
  ],
  "send_at": "2025-01-21T10:30:00.000Z",
  "model_concerned": {
    "type": "Story",
    "model_concerned": {...}
  }
}
```

## 🔐 Cryptage des messages

Le projet utilise le même système de cryptage que Laravel :
- Algorithme : AES-256-CBC
- Clé : Dérivée de `ENCRYPTION_KEY` dans `.env`
- Les messages sont automatiquement cryptés avant stockage
- Les messages sont automatiquement décryptés lors de la lecture

## 🗄️ Modèles de base de données

Le projet utilise les tables Laravel existantes :
- `users`
- `user_profiles`
- `chats`
- `chat_messages`
- `chat_message_files`
- `shops` (optionnel)

**Important** : Le serveur Node.js n'exécute PAS de migrations. Il utilise les tables existantes créées par Laravel.

## 🚀 Intégration avec Laravel

### 1. Partage de la base de données
Les deux applications partagent la même base MySQL.

### 2. Partage du JWT Secret
Utilisez la même clé JWT dans les deux projets.

### 3. Partage de la clé de cryptage
Utilisez la même `APP_KEY` Laravel comme `ENCRYPTION_KEY` dans Node.js.

### 4. URLs
- Laravel API : `http://localhost:8000/api`
- Node.js API : `http://localhost:3000/api`
- Socket.IO : `http://localhost:3000`

### 5. Déploiement
Vous pouvez :
- Déployer les deux serveurs séparément
- Utiliser un reverse proxy (Nginx) pour router les requêtes
- Utiliser le même domaine avec des sous-domaines différents

## 📝 Exemple d'utilisation Frontend

```javascript
// Connexion Socket.IO
const socket = io('http://localhost:3000', {
  auth: { token: localStorage.getItem('jwt_token') }
});

// Écouter les nouveaux messages
socket.on('new_message', (data) => {
  // Mettre à jour l'UI
  appendMessageToChat(data.message);
  updateChatList(data.chatId);
});

// Rejoindre un chat lors de l'ouverture
socket.emit('join_chat', currentChatId);

// Envoyer un message via REST API
const sendMessage = async (senderRef, receiverRef, content, files) => {
  const formData = new FormData();
  formData.append('content', content);
  
  files.forEach(file => {
    formData.append('files', file);
  });

  const response = await fetch(
    `http://localhost:3000/api/chats/${senderRef}/${receiverRef}?sm=User&rm=Shop&lang=fr`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    }
  );

  return response.json();
};
```

## 🛠️ Développement

### Structure du projet
```
realtime-chat/
├── app.js              # Point d'entrée
├── config/               # Configuration
│   ├── db.js            # Sequelize
│   └── jwt.js           # JWT config
├── controllers/          # Contrôleurs
│   └── ChatController.js
├── helpers/             # Helpers
│   ├── ResponseHelper.js
│   ├── GetProfileActifHelper.js
│   └── GeneralHelper.js
├── middleware/          # Middleware
│   └── JwtAuthMiddleware.js
├── models/             # Modèles Sequelize
│   ├── User.js
│   ├── Chat.js
│   └── ...
├── services/           # Services métier
│   ├── ChatService.js
│   └── FileService.js
├── routes/            # Routes API
│   └── chatRoutes.js
└── uploads/          # Fichiers uploadés
```

## ⚠️ Notes importantes

1. **Pas de migrations** : Le serveur Node.js ne crée pas de tables, il utilise celles de Laravel
2. **Même base de données** : Assurez-vous que les deux applications pointent vers la même base
3. **Cryptage** : Utilisez exactement la même clé de cryptage que Laravel
4. **JWT** : Les tokens JWT générés par Laravel doivent être valides pour Node.js
5. **Socket.IO** : Les clients doivent se connecter avec un token JWT valide

## 🐛 Dépannage

### Le serveur ne démarre pas
- Vérifiez que MySQL est démarré
- Vérifiez les credentials dans `.env`
- Vérifiez que le port 3000 est libre

### Erreur d'authentification JWT
- Vérifiez que `JWT_SECRET` est identique à Laravel
- Vérifiez le format du token (doit commencer par "Bearer ")

### Messages non décryptés
- Vérifiez que `ENCRYPTION_KEY` est identique à Laravel `APP_KEY`

### Socket.IO ne fonctionne pas
- Vérifiez que le client se connecte avec un token valide
- Vérifiez les CORS si le frontend est sur un domaine différent

## 📄 Licence

MIT

## 👥 Support

Pour toute question ou problème, consultez la documentation ou créez une issue.