const admin = require('../../core/firebase');
const db = require('../../core/database');
const logger = require('../../core/logger');

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    // 1. Verify with Firebase (Checks validity + expiry)
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;

    // 2. Sync with PostgreSQL (Lazy Registration)
    // If user doesn't exist, create them. If they do, update login time.
    const query = `
      INSERT INTO users (firebase_uid, email, display_name, photo_url, last_login)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (firebase_uid) 
      DO UPDATE SET last_login = NOW(), 
                    display_name = COALESCE(EXCLUDED.display_name, users.display_name),
                    photo_url = COALESCE(EXCLUDED.photo_url, users.photo_url)
      RETURNING id, subscription_plan, daily_search_count;
    `;
    
    const values = [
      decodedToken.uid, 
      decodedToken.email || `anon_${decodedToken.uid}@dealhunt.in`,
      decodedToken.name || 'Hunter',
      decodedToken.picture || null
    ];

    const { rows } = await db.query(query, values);
    
    // Attach DB info to request object for Routes to use
    req.user.dbId = rows[0].id; 
    req.user.plan = rows[0].subscription_plan;
    
    next();

  } catch (error) {
    logger.warn(`Auth Failed: ${error.message}`);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

module.exports = verifyToken;