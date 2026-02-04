const express = require('express');
const router = express.Router();
const db = require('../../core/database');
const verifyToken = require('../middleware/auth');
const logger = require('../../core/logger');

// GET /api/user/profile
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const query = `
      SELECT id, email, display_name, photo_url, subscription_plan, 
             daily_search_count, created_at, abuse_score
      FROM users WHERE id = $1
    `;
    const { rows } = await db.query(query, [req.user.dbId]);
    
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    
    // Calculate stats
    const wishlistCount = await db.query('SELECT count(*) FROM watchlists WHERE user_id = $1', [req.user.dbId]);
    
    res.json({
      ...rows[0],
      stats: {
        wishlist: parseInt(wishlistCount.rows[0].count),
        searchesToday: rows[0].daily_search_count
      }
    });

  } catch (error) {
    logger.error('Get Profile Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/user/history
router.get('/history', verifyToken, async (req, res) => {
  try {
    const query = `
      SELECT query, created_at, results_count 
      FROM user_searches 
      WHERE user_id = $1 
      ORDER BY created_at DESC LIMIT 20
    `;
    const { rows } = await db.query(query, [req.user.dbId]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;