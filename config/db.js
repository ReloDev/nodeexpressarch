const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    // logging: console.log,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    timezone: '+00:00',
    define: {
      timestamps: true,
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at'
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Import models
db.User = require('../models/User')(sequelize, Sequelize);
db.UserProfile = require('../models/UserProfile')(sequelize, Sequelize);
db.Chat = require('../models/Chat')(sequelize, Sequelize);
db.ChatMessage = require('../models/ChatMessage')(sequelize, Sequelize);
db.ChatMessageFile = require('../models/ChatMessageFile')(sequelize, Sequelize);
db.Shop = require('../models/Shop')(sequelize, Sequelize);
db.Story = require('../models/Story')(sequelize, Sequelize);
db.Product = require('../models/Product')(sequelize, Sequelize);

// Define relationships
// User relationships
db.User.hasMany(db.UserProfile, { foreignKey: 'user_id', as: 'profiles' });
db.UserProfile.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });

db.User.hasMany(db.Shop, { foreignKey: 'user_id', as: 'shops' });
db.Shop.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });

// Chat relationships
db.Chat.hasMany(db.ChatMessage, { foreignKey: 'chat_id', as: 'messages' });
db.ChatMessage.belongsTo(db.Chat, { foreignKey: 'chat_id', as: 'chat' });

// ChatMessage relationships
db.ChatMessage.hasMany(db.ChatMessageFile, { foreignKey: 'message_id', as: 'files' });
db.ChatMessageFile.belongsTo(db.ChatMessage, { foreignKey: 'message_id', as: 'message' });

db.ChatMessage.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });

// Shop relationships
db.Shop.hasMany(db.Product, { foreignKey: 'shop_id', as: 'products' });
db.Product.belongsTo(db.Shop, { foreignKey: 'shop_id', as: 'shop' });

module.exports = db;