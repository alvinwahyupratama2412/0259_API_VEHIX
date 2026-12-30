'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transactions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      offerId: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: {
          model: 'deal_offers',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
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
      finalPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      purchaseMethod: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      shippingAddressId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'addresses',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      shippingAddressSnapshot: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      buyerLatitude: {
        type: Sequelize.DECIMAL(10, 7),
        allowNull: true,
      },
      buyerLongitude: {
        type: Sequelize.DECIMAL(10, 7),
        allowNull: true,
      },
      sellerLatitude: {
        type: Sequelize.DECIMAL(10, 7),
        allowNull: true,
      },
      sellerLongitude: {
        type: Sequelize.DECIMAL(10, 7),
        allowNull: true,
      },
      distanceKm: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
      },
      distanceSource: {
        type: Sequelize.STRING(40),
        allowNull: true,
      },
      codEligible: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      idempotencyKey: {
        type: Sequelize.STRING(100),
        allowNull: true,
        unique: true,
      },
      confirmedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      completedAt: {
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

    await queryInterface.addIndex('transactions', ['buyerId'], { name: 'transactions_buyer_id_idx' });
    await queryInterface.addIndex('transactions', ['sellerId'], { name: 'transactions_seller_id_idx' });
    await queryInterface.addIndex('transactions', ['vehicleId'], { name: 'transactions_vehicle_id_idx' });
    await queryInterface.addIndex('transactions', ['status'], { name: 'transactions_status_idx' });
    await queryInterface.addIndex('transactions', ['purchaseMethod'], { name: 'transactions_purchase_method_idx' });

    await queryInterface.createTable('payments', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      transactionId: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: {
          model: 'transactions',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      amount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
      },
      method: {
        type: Sequelize.STRING(40),
        allowNull: false,
        defaultValue: 'simulation',
      },
      status: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: 'pending',
      },
      isSimulation: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      referenceCode: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      paidAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      failureReason: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      metadata: {
        type: Sequelize.JSONB,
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

    await queryInterface.addIndex('payments', ['status'], { name: 'payments_status_idx' });

    await queryInterface.createTable('transaction_status_histories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      transactionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'transactions',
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
      previousStatus: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      newStatus: {
        type: Sequelize.STRING(30),
        allowNull: false,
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

    await queryInterface.addIndex('transaction_status_histories', ['transactionId', 'createdAt'], {
      name: 'transaction_status_histories_tx_created_at_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('transaction_status_histories');
    await queryInterface.dropTable('payments');
    await queryInterface.dropTable('transactions');
  },
};
