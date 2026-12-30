'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ChatbotSession extends Model {
    static associate(models) {
      ChatbotSession.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
      });
      ChatbotSession.hasMany(models.ChatbotMessage, {
        foreignKey: 'sessionId',
        as: 'messages',
      });
    }
  }

  ChatbotSession.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(150),
        allowNull: false,
        defaultValue: 'Percakapan Baru',
      },
    },
    {
      sequelize,
      modelName: 'ChatbotSession',
      tableName: 'chatbot_sessions',
    }
  );

  return ChatbotSession;
};
