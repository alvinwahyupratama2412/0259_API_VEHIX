'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Transaction extends Model {
    static associate(models) {
      Transaction.belongsTo(models.DealOffer, {
        foreignKey: 'offerId',
        as: 'offer',
      });
      Transaction.belongsTo(models.Vehicle, {
        foreignKey: 'vehicleId',
        as: 'vehicle',
      });
      Transaction.belongsTo(models.User, {
        foreignKey: 'buyerId',
        as: 'buyer',
      });
      Transaction.belongsTo(models.User, {
        foreignKey: 'sellerId',
        as: 'seller',
      });
      Transaction.belongsTo(models.Address, {
        foreignKey: 'shippingAddressId',
        as: 'shippingAddress',
      });
      Transaction.hasOne(models.Payment, {
        foreignKey: 'transactionId',
        as: 'payment',
      });
      Transaction.hasMany(models.TransactionStatusHistory, {
        foreignKey: 'transactionId',
        as: 'statusHistory',
      });
    }
  }

  Transaction.init(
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
        unique: true,
      },
      vehicleId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      buyerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      sellerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      finalPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
      },
      purchaseMethod: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      shippingAddressId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      shippingAddressSnapshot: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      buyerLatitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      buyerLongitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      sellerLatitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      sellerLongitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      distanceKm: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
      },
      distanceSource: {
        type: DataTypes.STRING(40),
        allowNull: true,
      },
      codEligible: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      idempotencyKey: {
        type: DataTypes.STRING(100),
        allowNull: true,
        unique: true,
      },
      confirmedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      completedAt: {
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
      modelName: 'Transaction',
      tableName: 'transactions',
    }
  );

  return Transaction;
};
