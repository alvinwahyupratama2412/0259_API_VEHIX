'use strict';

const transactionService = require('../services/transaction.service');

const checkCodEligibility = async (req, res, next) => {
  try {
    const result = await transactionService.checkCodEligibility(
      req.user.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: result.reason,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const checkout = async (req, res, next) => {
  try {
    const headerKey = req.headers['idempotency-key'];
    const transaction = await transactionService.checkout(
      req.user.id,
      req.body,
      headerKey
    );

    res.status(201).json({
      success: true,
      message: 'Transaksi berhasil dibuat',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

const getTransactions = async (req, res, next) => {
  try {
    const result = await transactionService.getTransactions(
      req.user.id,
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Daftar transaksi berhasil diambil',
      data: result.transactions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await transactionService.getTransactionById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Detail transaksi berhasil diambil',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

const simulatePayment = async (req, res, next) => {
  try {
    const transaction = await transactionService.simulatePayment(
      req.user.id,
      req.params.id,
      req.body
    );

    const isPaid = transaction.status === 'paid_simulated';

    res.status(200).json({
      success: true,
      isSimulation: true,
      message: isPaid
        ? 'Simulasi pembayaran berhasil. Catatan: ini bukan pembayaran uang sungguhan.'
        : 'Simulasi pembayaran gagal. Anda dapat mencoba ulang.',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

const updateTransactionStatus = async (req, res, next) => {
  try {
    const transaction = await transactionService.updateTransactionStatus(
      req.user.id,
      req.params.id,
      req.body.status,
      req.body.notes
    );

    res.status(200).json({
      success: true,
      message: 'Status transaksi berhasil diperbarui',
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkCodEligibility,
  checkout,
  getTransactions,
  getTransactionById,
  simulatePayment,
  updateTransactionStatus,
};
