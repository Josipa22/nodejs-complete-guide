const ITEMS_PER_PAGE = 3;

exports.ITEMS_PER_PAGE = ITEMS_PER_PAGE;

exports.getPage = (req) => Math.max(1, Math.floor(+req.query.page) || 1);

exports.getPagination = (page, totalItems) => ({
    currentPage: page,
    hasNextPage: totalItems > page * ITEMS_PER_PAGE,
    hasPreviousPage: page > 1,
    nextPage: page + 1,
    previousPage: page - 1,
    lastPage: Math.ceil(totalItems / ITEMS_PER_PAGE),
});

exports.findPage = (query, page) =>
    query.skip((page - 1) * ITEMS_PER_PAGE).limit(ITEMS_PER_PAGE);
