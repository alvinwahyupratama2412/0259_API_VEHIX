'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('analysis_drafts', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      vehicleId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'vehicles',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      analysisResult: {
        type: Sequelize.JSONB,
        allowNull: false,
      },
      marketReference: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      canEstimatePrice: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      expiresAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      usedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex('analysis_drafts', ['userId'], { name: 'analysis_drafts_user_id_idx' });
    await queryInterface.addIndex('analysis_drafts', ['vehicleId'], { name: 'analysis_drafts_vehicle_id_idx' });
    await queryInterface.addIndex('analysis_drafts', ['expiresAt'], { name: 'analysis_drafts_expires_at_idx' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('analysis_drafts');
  },
};
