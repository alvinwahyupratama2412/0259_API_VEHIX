'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class VehicleEstimation extends Model {
    static associate(models) {
      VehicleEstimation.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
      });

      VehicleEstimation.belongsTo(models.Vehicle, {
        foreignKey: 'vehicleId',
        as: 'vehicle',
      });
    }
  }

  VehicleEstimation.init({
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
    estimatedMinPrice: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    estimatedMaxPrice: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    analysisResult: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    source: {
      type: DataTypes.STRING(40),
      allowNull: false,
      defaultValue: 'user_manual',
    },
    isUserEdited: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    draftId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  }, {
    sequelize,
    modelName: 'VehicleEstimation',
    tableName: 'vehicle_estimations',
  });

  return VehicleEstimation;
};