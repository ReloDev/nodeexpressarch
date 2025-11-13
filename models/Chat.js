module.exports = (sequelize, DataTypes) => {
  const Chat = sequelize.define('Chat', {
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
    sender_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    receiver_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    sender_model: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: 'Fully qualified model class name for sender'
    },
    receiver_model: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: 'Fully qualified model class name for receiver'
    },
    last_message: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    last_message_id: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    is_read: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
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
    tableName: 'chats',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        fields: ['sender_id', 'sender_model']
      },
      {
        fields: ['receiver_id', 'receiver_model']
      },
      {
        fields: ['reference']
      }
    ]
  });

  return Chat;
};