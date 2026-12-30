'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ChatbotMessage extends Model {
    static associate(models) {
      ChatbotMessage.belongsTo(models.ChatbotSession, {
        foreignKey: 'sessionId',
        as: 'session',
      });
    }
  }

  ChatbotMessage.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      sessionId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'ChatbotMessage',
      tableName: 'chatbot_messages',
    }
  );

  return ChatbotMessage;
};
