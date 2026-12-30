'use strict';

const { User, UserProfile } = require('../models');

const getProfile = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'name', 'email', 'phone', 'createdAt', 'updatedAt'],
    include: [
      {
        model: UserProfile,
        as: 'profile',
        attributes: ['bio', 'avatarUrl', 'city'],
      },
    ],
  });

  if (!user) {
    const error = new Error('User tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return user;
};

const updateProfile = async (userId, payload) => {
  const { name, phone, bio, city, avatarUrl } = payload;

  const user = await User.findByPk(userId);
  if (!user) {
    const error = new Error('User tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  const [profile] = await UserProfile.findOrCreate({
    where: { userId },
    defaults: { userId },
  });

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();

  if (bio !== undefined) profile.bio = bio;
  if (city !== undefined) profile.city = city;
  if (avatarUrl !== undefined) profile.avatarUrl = avatarUrl;
  await profile.save();

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    profile: {
      bio: profile.bio ?? null,
      city: profile.city ?? null,
      avatarUrl: profile.avatarUrl ?? null,
    },
  };
};

module.exports = {
  getProfile,
  updateProfile,
};
