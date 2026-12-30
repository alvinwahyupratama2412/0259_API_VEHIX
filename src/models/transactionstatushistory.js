'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class TransactionStatusHistory extends Model {
    static associate(models) {
      TransactionStatusHistory.belongsTo(models.Transaction, {
        foreignKey: 'transactionId',
        as: 'transaction',
      });
      TransactionStatusHistory.belongsTo(models.User, {
        foreignKey: 'actorId',
        as: 'actor',
      });
    }
  }

  TransactionStatusHistory.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      transactionId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      actorId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      previousStatus: {
        type: DataTypes.STRING(30),
        allowNull: true,
      },
      newStatus: {
        type: DataTypes.STRING(30),
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'TransactionStatusHistory',
      tableName: 'transaction_status_histories',
    }
  );

  return TransactionStatusHistory;
};
