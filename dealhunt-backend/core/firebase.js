const admin = require('firebase-admin');
const config = require('../config');
const logger = require('./logger');

try {
  // Check if we have credentials
  if (!config.firebase.projectId) {
    logger.warn('Firebase credentials missing. Auth will fail.');
  } else {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: config.firebase.projectId,
        clientEmail: config.firebase.clientEmail,
        // Handle newline characters in private key (common env var issue)
        privateKey: config.firebase.privateKey 
          ? config.firebase.privateKey.replace(/\\n/g, '\n') 
          : undefined
      })
    });
    logger.info('Firebase Admin initialized');
  }
} catch (error) {
  logger.error('Firebase Init Error:', error.message);
}

module.exports = admin;