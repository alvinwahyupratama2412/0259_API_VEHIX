'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class VehicleImage extends Model {
    static associate(models) {
      VehicleImage.belongsTo(models.Vehicle, {
        foreignKey: 'vehicleId',
        as: 'vehicle',
      });
    }
  }

  VehicleImage.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    vehicleId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    imageUrl: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    publicId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  }, {
    sequelize,
    modelName: 'VehicleImage',
    tableName: 'vehicle_images',
  });

  return VehicleImage;
};