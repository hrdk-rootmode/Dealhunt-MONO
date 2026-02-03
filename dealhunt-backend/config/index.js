require('dotenv').config();
const platforms = require('../scraper/platforms'); // Auto-loaded

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 3000,
  isDev: process.env.NODE_ENV !== 'production',
  isProd: process.env.NODE_ENV === 'production',

  database: { url: process.env.DATABASE_URL },
  redis: { url: process.env.REDIS_URL },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  },

  groq: { apiKey: process.env.GROQ_API_KEY },
  github: { token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPO },

  security: {
    jwtSecret: process.env.JWT_SECRET,
    signingKey: process.env.REQUEST_SIGNING_KEY
  },

  // Dynamic platforms accessible everywhere
  platforms: platforms,

  limits: {
    anonymousSearches: 3,
    rateLimit: { windowMs: 15 * 60 * 1000, max: 100 }
  }
};