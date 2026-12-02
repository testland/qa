module.exports = {
  testMatch: ['**/test/**/*.test.ts'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  collectCoverage: true,
  coverageReporters: ['lcov', 'text-summary'],
};
