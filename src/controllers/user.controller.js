
'use strict';

const userService = require('../services/user.service');

const getProfile = async (req, res, next) => {
  try {
    const user = await userService.getProfile(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diambil',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const data = await userService.updateProfile(req.user.id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui',
      data,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile };

