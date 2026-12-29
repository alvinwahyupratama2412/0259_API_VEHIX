'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class AnalysisDraft extends Model {
    static associate(models) {
      AnalysisDraft.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
      });
      AnalysisDraft.belongsTo(models.Vehicle, {
        foreignKey: 'vehicleId',
        as: 'vehicle',
      });
    }
  }

  AnalysisDraft.init(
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
      vehicleId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      analysisResult: {
        type: DataTypes.JSONB,
        allowNull: false,
      },
      marketReference: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      canEstimatePrice: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      usedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'AnalysisDraft',
      tableName: 'analysis_drafts',
    }
  );

  return AnalysisDraft;
};
