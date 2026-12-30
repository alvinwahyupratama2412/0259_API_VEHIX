'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Coordinates on vehicles (seller listing location) for COD eligibility
    await queryInterface.addColumn('vehicles', 'latitude', {
      type: Sequelize.DECIMAL(10, 7),
      allowNull: true,
    });
    await queryInterface.addColumn('vehicles', 'longitude', {
      type: Sequelize.DECIMAL(10, 7),
      allowNull: true,
    });

    // Coordinates on addresses for COD eligibility
    await queryInterface.addColumn('addresses', 'latitude', {
      type: Sequelize.DECIMAL(10, 7),
      allowNull: true,
    });
    await queryInterface.addColumn('addresses', 'longitude', {
      type: Sequelize.DECIMAL(10, 7),
      allowNull: true,
    });

    // Provenance metadata on vehicle_estimations to prevent spoofing AI output
    await queryInterface.addColumn('vehicle_estimations', 'source', {
      type: Sequelize.STRING(40),
      allowNull: false,
      defaultValue: 'user_manual',
    });
    await queryInterface.addColumn('vehicle_estimations', 'isUserEdited', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn('vehicle_estimations', 'draftId', {
      type: Sequelize.UUID,
      allowNull: true,
    });

    // Helpful indexes for performance
    await queryInterface.addIndex('vehicles', ['userId'], { name: 'vehicles_user_id_idx' });
    await queryInterface.addIndex('vehicles', ['listingStatus'], { name: 'vehicles_listing_status_idx' });
    await queryInterface.addIndex('vehicles', ['vehicleType', 'brand', 'model'], { name: 'vehicles_type_brand_model_idx' });
    await queryInterface.addIndex('vehicle_estimations', ['userId'], { name: 'vehicle_estimations_user_id_idx' });
    await queryInterface.addIndex('vehicle_estimations', ['vehicleId'], { name: 'vehicle_estimations_vehicle_id_idx' });
    await queryInterface.addIndex('addresses', ['userId'], { name: 'addresses_user_id_idx' });
    await queryInterface.addIndex('favorites', ['userId'], { name: 'favorites_user_id_idx' });
    await queryInterface.addIndex('refresh_tokens', ['userId'], { name: 'refresh_tokens_user_id_idx' });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('refresh_tokens', 'refresh_tokens_user_id_idx');
    await queryInterface.removeIndex('favorites', 'favorites_user_id_idx');
    await queryInterface.removeIndex('addresses', 'addresses_user_id_idx');
    await queryInterface.removeIndex('vehicle_estimations', 'vehicle_estimations_vehicle_id_idx');
    await queryInterface.removeIndex('vehicle_estimations', 'vehicle_estimations_user_id_idx');
    await queryInterface.removeIndex('vehicles', 'vehicles_type_brand_model_idx');
    await queryInterface.removeIndex('vehicles', 'vehicles_listing_status_idx');
    await queryInterface.removeIndex('vehicles', 'vehicles_user_id_idx');

    await queryInterface.removeColumn('vehicle_estimations', 'draftId');
    await queryInterface.removeColumn('vehicle_estimations', 'isUserEdited');
    await queryInterface.removeColumn('vehicle_estimations', 'source');

    await queryInterface.removeColumn('addresses', 'longitude');
    await queryInterface.removeColumn('addresses', 'latitude');

    await queryInterface.removeColumn('vehicles', 'longitude');
    await queryInterface.removeColumn('vehicles', 'latitude');
  },
};
