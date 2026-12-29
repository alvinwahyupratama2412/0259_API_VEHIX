
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasOne(models.UserProfile, {
        foreignKey: 'userId',
        as: 'profile',
      });

      User.hasMany(models.Vehicle, {
        foreignKey: 'userId',
        as: 'vehicles',
      });

      User.hasMany(models.VehicleEstimation, {
        foreignKey: 'userId',
        as: 'estimations',
      });
      User.hasMany(models.Favorite, {
        foreignKey: 'userId',
        as: 'favorites',
      });
      User.hasMany(models.Address, {
        foreignKey: 'userId',
        as: 'addresses',
      });
      User.hasMany(models.AnalysisDraft, {
        foreignKey: 'userId',
        as: 'analysisDrafts',
      });
      User.hasMany(models.ConversationParticipant, {
        foreignKey: 'userId',
        as: 'conversationParticipants',
      });
      User.hasMany(models.Message, {
        foreignKey: 'senderId',
        as: 'sentMessages',
      });
      User.hasMany(models.DealOffer, {
        foreignKey: 'sellerId',
        as: 'sentOffers',
      });
      User.hasMany(models.DealOffer, {
        foreignKey: 'buyerId',
        as: 'receivedOffers',
      });
      User.hasMany(models.Transaction, {
        foreignKey: 'buyerId',
        as: 'purchases',
      });
      User.hasMany(models.Transaction, {
        foreignKey: 'sellerId',
        as: 'sales',
      });
      User.hasMany(models.ChatbotSession, {
        foreignKey: 'userId',
        as: 'chatbotSessions',
      });
    }
  }

  User.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
    }
  );

  return User;
};
