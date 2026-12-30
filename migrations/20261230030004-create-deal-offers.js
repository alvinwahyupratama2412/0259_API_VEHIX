'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('deal_offers', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      conversationId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'conversations',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      vehicleId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'vehicles',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      sellerId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      buyerId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      offeredPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      purchaseMethod: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'pending',
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      version: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      respondedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      cancelledAt: {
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

    await queryInterface.addIndex('deal_offers', ['conversationId'], { name: 'deal_offers_conversation_id_idx' });
    await queryInterface.addIndex('deal_offers', ['vehicleId'], { name: 'deal_offers_vehicle_id_idx' });
    await queryInterface.addIndex('deal_offers', ['sellerId'], { name: 'deal_offers_seller_id_idx' });
    await queryInterface.addIndex('deal_offers', ['buyerId'], { name: 'deal_offers_buyer_id_idx' });
    await queryInterface.addIndex('deal_offers', ['status'], { name: 'deal_offers_status_idx' });

    await queryInterface.createTable('offer_histories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      offerId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'deal_offers',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      actorId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      action: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      previousPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: true,
      },
      newPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: true,
      },
      previousMethod: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      newMethod: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      previousStatus: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      newStatus: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      notes: {
        type: Sequelize.TEXT,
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

    await queryInterface.addIndex('offer_histories', ['offerId', 'createdAt'], {
      name: 'offer_histories_offer_created_at_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('offer_histories');
    await queryInterface.dropTable('deal_offers');
  },
};
