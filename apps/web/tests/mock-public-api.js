function response(data, limit = 100) {
  const items = Array.isArray(data) ? data : data.categories || data.stores || [];
  return Promise.resolve({
    ok: true,
    json: () => Promise.resolve({
      success: true,
      data,
      pagination: { page: 1, limit, total: items.length, totalPages: items.length ? 1 : 0 },
    }),
  });
}

export function mockPublicApi({ categories = [], stores = [], coupons = [], trending = [] } = {}) {
  global.fetch = jest.fn((input) => {
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname.endsWith('/categories')) return response({ categories });
    if (url.pathname.endsWith('/stores')) return response({ stores });
    if (url.pathname.endsWith('/trending')) return response(trending);
    if (url.pathname.endsWith('/coupons')) return response(coupons);
    return response([]);
  });
}
