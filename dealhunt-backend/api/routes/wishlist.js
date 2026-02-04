const express = require('express');
const router = express.Router();
const db = require('../../core/database');
const verifyToken = require('../middleware/auth');
const logger = require('../../core/logger');

// GET /api/wishlist
router.get('/', verifyToken, async (req, res) => {
  try {
    // Complex join to get Product + Latest Price + Platform info
    const query = `
      SELECT w.id as wishlist_id, w.target_price, w.created_at as added_at,
             p.id as product_id, p.title, p.image_url,
             pl.current_price, pl.original_price, pl.in_stock, pl.product_url,
             pf.name as platform_name, pf.display_name as platform
      FROM watchlists w
      JOIN products p ON w.product_id = p.id
      JOIN product_links pl ON p.id = pl.product_id
      JOIN platforms pf ON pl.platform_id = pf.id
      WHERE w.user_id = $1
      ORDER BY w.created_at DESC
    `;
    const { rows } = await db.query(query, [req.user.dbId]);
    res.json(rows);
  } catch (error) {
    logger.error('Get Wishlist Error:', error);
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

// POST /api/wishlist (Add Item)
router.post('/', verifyToken, async (req, res) => {
  const { productId, targetPrice } = req.body;

  if (!productId) return res.status(400).json({ error: 'Product ID required' });

  try {
    // 1. Check Plan Limits
    if (req.user.plan === 'free') {
      const countRes = await db.query('SELECT count(*) FROM watchlists WHERE user_id = $1', [req.user.dbId]);
      if (parseInt(countRes.rows[0].count) >= 5) {
        return res.status(403).json({ 
          error: 'Free limit reached (5 items). Upgrade to Pro for more!',
          code: 'LIMIT_REACHED'
        });
      }
    }

    // 2. Add to Wishlist (Upsert to prevent duplicates)
    const query = `
      INSERT INTO watchlists (user_id, product_id, target_price, notify_on_any_drop)
      VALUES ($1, $2, $3, true)
      ON CONFLICT (user_id, product_id) 
      DO UPDATE SET target_price = EXCLUDED.target_price
      RETURNING id
    `;
    
    const { rows } = await db.query(query, [req.user.dbId, productId, targetPrice || null]);

    // 3. Increment global watch count (for Trending logic)
    await db.query('UPDATE products SET watch_count = watch_count + 1 WHERE id = $1', [productId]);

    res.json({ message: 'Added to wishlist', id: rows[0].id });

  } catch (error) {
    logger.error('Add Wishlist Error:', error);
    res.status(500).json({ error: 'Failed to add to wishlist' });
  }
});

// DELETE /api/wishlist/:id
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM watchlists WHERE id = $1 AND user_id = $2', [req.params.id, req.user.dbId]);
    res.json({ message: 'Removed from wishlist' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove' });
  }
});

module.exports = router;