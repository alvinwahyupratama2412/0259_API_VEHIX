'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class OfferHistory extends Model {
    static associate(models) {
      OfferHistory.belongsTo(models.DealOffer, {
        foreignKey: 'offerId',
        as: 'offer',
      });
      OfferHistory.belongsTo(models.User, {
        foreignKey: 'actorId',
        as: 'actor',
      });
    }
  }

  OfferHistory.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      offerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      actorId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      action: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      previousPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
      },
      newPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
      },
      previousMethod: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      newMethod: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      previousStatus: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      newStatus: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'OfferHistory',
      tableName: 'offer_histories',
    }
  );

  return OfferHistory;
};
