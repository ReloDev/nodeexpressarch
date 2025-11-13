module.exports = (sequelize, DataTypes) => {
  const ChatMessageFile = sequelize.define('ChatMessageFile', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    reference: {
      type: DataTypes.STRING(255),
      unique: true,
      allowNull: false,
      defaultValue: () => {
        const { v4: uuidv4 } = require('uuid');
        return uuidv4();
      }
    },
    message_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'chat_messages',
        key: 'id'
      }
    },
    filepath: {
      type: DataTypes.STRING(500),
      allowNull: false
    },
    extension: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'chat_message_files',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['message_id']
      }
    ]
  });

  return ChatMessageFile;
};