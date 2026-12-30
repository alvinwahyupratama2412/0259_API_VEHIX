'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class DealOffer extends Model {
    static associate(models) {
      DealOffer.belongsTo(models.Conversation, {
        foreignKey: 'conversationId',
        as: 'conversation',
      });
      DealOffer.belongsTo(models.Vehicle, {
        foreignKey: 'vehicleId',
        as: 'vehicle',
      });
      DealOffer.belongsTo(models.User, {
        foreignKey: 'sellerId',
        as: 'seller',
      });
      DealOffer.belongsTo(models.User, {
        foreignKey: 'buyerId',
        as: 'buyer',
      });
      DealOffer.hasMany(models.OfferHistory, {
        foreignKey: 'offerId',
        as: 'history',
      });
      DealOffer.hasOne(models.Transaction, {
        foreignKey: 'offerId',
        as: 'transaction',
      });
    }
  }

  DealOffer.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      conversationId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      vehicleId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      sellerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      buyerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      offeredPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
      },
      purchaseMethod: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'pending',
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      version: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      respondedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      cancelledAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'DealOffer',
      tableName: 'deal_offers',
    }
  );

  return DealOffer;
};
