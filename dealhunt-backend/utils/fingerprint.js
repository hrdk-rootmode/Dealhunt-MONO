const crypto = require('crypto');

/**
 * Creates a normalized fingerprint for a product title.
 * Removes special chars, lowercase, sorts words to handle "Red iPhone" vs "iPhone Red"
 */
const generateFingerprint = (title, brand = '') => {
  if (!title) return null;

  // 1. Normalize: Lowercase + remove special chars (keep only letters/numbers)
  const normalized = `${brand} ${title}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '') // Remove symbols
    .replace(/\s+/g, ' ')        // Remove extra spaces
    .trim();

  // 2. Sort words (so "Samsung Galaxy S23" == "Galaxy S23 Samsung")
  const sorted = normalized.split(' ').sort().join(' ');

  // 3. Create SHA256 Hash
  return crypto.createHash('sha256').update(sorted).digest('hex');
};

module.exports = { generateFingerprint };