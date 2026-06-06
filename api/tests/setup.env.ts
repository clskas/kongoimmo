process.env.NODE_ENV = 'test';
process.env.OTP_MOCK = 'true';
process.env.JWT_SECRET = 'kongoimmo-test-jwt-secret-regression';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://kongoimmo:kongoimmo_test@127.0.0.1:5435/kongoimmo_test';
