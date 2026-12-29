'use strict';

const parsePagination = (query = {}, defaultLimit = 10, maxLimit = 50) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  const offset = (page - 1) * limit;

  return { page, limit, offset };
};

const buildPaginationMeta = (totalItems, page, limit) => {
  const totalPages = Math.ceil(totalItems / limit) || 0;

  return {
    totalItems,
    totalPages,
    currentPage: page,
    limit,
    hasNextPage: page * limit < totalItems,
    hasPreviousPage: page > 1,
  };
};

module.exports = {
  parsePagination,
  buildPaginationMeta,
};
