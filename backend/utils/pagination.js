/**
 * Parses and bounds pagination and sorting query parameters safely.
 */
const parsePagination = (query = {}, allowedSortFields = ['createdAt']) => {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
  const skip = (page - 1) * limit;

  const requestedSortBy = typeof query.sortBy === 'string' ? query.sortBy : 'createdAt';
  const sortBy = allowedSortFields.includes(requestedSortBy) ? requestedSortBy : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return {
    page,
    limit,
    skip,
    sort: { [sortBy]: sortOrder }
  };
};

const buildPaginationMeta = (total, page, limit) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
};

export { parsePagination, buildPaginationMeta };

