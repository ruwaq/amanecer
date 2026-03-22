// Mock for @amanecer/db/client — no real SQLite in tests
const chainable = () => {
  const chain = {};
  chain.from = jest.fn(() => chain);
  chain.where = jest.fn(() => chain);
  chain.orderBy = jest.fn(() => chain);
  chain.limit = jest.fn(() => Promise.resolve([]));
  chain.values = jest.fn(() => Promise.resolve());
  chain.set = jest.fn(() => chain);
  chain.innerJoin = jest.fn(() => chain);
  chain.leftJoin = jest.fn(() => chain);
  return chain;
};

module.exports = {
  db: {
    select: jest.fn(chainable),
    insert: jest.fn(chainable),
    update: jest.fn(chainable),
    delete: jest.fn(chainable),
    run: jest.fn(() => Promise.resolve()),
  },
};
