
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Vehicle extends Model {
    static associate(models) {
      Vehicle.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'owner',
      });
      Vehicle.hasMany(models.VehicleImage, {
        foreignKey: 'vehicleId',
        as: 'images',
      });
      Vehicle.hasMany(models.VehicleEstimation, {
        foreignKey: 'vehicleId',
        as: 'estimations',
      });
      Vehicle.hasMany(models.Favorite, {
        foreignKey: 'vehicleId',
        as: 'favorites',
      });
      Vehicle.hasMany(models.AnalysisDraft, {
        foreignKey: 'vehicleId',
        as: 'analysisDrafts',
      });
      Vehicle.hasMany(models.Conversation, {
        foreignKey: 'vehicleId',
        as: 'conversations',
      });
      Vehicle.hasMany(models.DealOffer, {
        foreignKey: 'vehicleId',
        as: 'offers',
      });
      Vehicle.hasMany(models.Transaction, {
        foreignKey: 'vehicleId',
        as: 'transactions',
      });
    }
  }

  Vehicle.init(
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
      vehicleType: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      brand: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      model: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      year: DataTypes.INTEGER,
      variant: DataTypes.STRING,
      mileage: DataTypes.INTEGER,
      condition: DataTypes.STRING,
      defects: DataTypes.TEXT,
      damages: DataTypes.TEXT,
            modifications: DataTypes.TEXT,

      price: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      location: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      latitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      longitude: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: true,
      },
      listingStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'inactive',
      },
    },
    {
      sequelize,
      modelName: 'Vehicle',
      tableName: 'vehicles',
    }
  );

  return Vehicle;
};
