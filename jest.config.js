// Strefa z polską zmianą czasu, żeby testy granic tygodni były powtarzalne.
process.env.TZ = 'Europe/Warsaw';

module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
