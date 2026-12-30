'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('vehicles', 'price', {
      type: Sequelize.DECIMAL(15, 2),
      allowNull: true,
    });

    await queryInterface.addColumn('vehicles', 'description', {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    await queryInterface.addColumn('vehicles', 'location', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn('vehicles', 'listingStatus', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'inactive',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('vehicles', 'listingStatus');
    await queryInterface.removeColumn('vehicles', 'location');
    await queryInterface.removeColumn('vehicles', 'description');
    await queryInterface.removeColumn('vehicles', 'price');
  },
};