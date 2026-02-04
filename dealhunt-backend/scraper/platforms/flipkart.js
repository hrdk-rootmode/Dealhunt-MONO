module.exports = {
  name: 'flipkart',
  displayName: 'Flipkart',
  baseUrl: 'https://www.flipkart.com',
  shortDomain: 'fkrt.it',
  affiliateTag: 'dealhunt123',
  weight: 9,
  enabled: true,

  searchUrl: 'https://www.flipkart.com/search?q={query}',

  urls: {
    product: [/flipkart\.com\/.*\/p\/([a-z0-9]{16})/i, 'https://www.flipkart.com/p/{id}'],
    short: [/fkrt\.it\/([a-zA-Z0-9_]+)/, 'https://fkrt.it/{id}']
  },

    categories: {
    mobiles: 'https://www.flipkart.com/search?q=mobiles&sort=popularity',
    laptops: 'https://www.flipkart.com/search?q=laptops&sort=popularity',
    audio: 'https://www.flipkart.com/search?q=headphones&sort=popularity',
    wearables: 'https://www.flipkart.com/search?q=smartwatches&sort=popularity'
  },

  list: {
    // ✅ Updated selectors based on actual Flipkart HTML (Feb 2026)
    // Main container: Each product is wrapped in an <a> tag
    item: [
      'a.k7wcnx',            // Primary: Product link wrapper
      'div[data-id]',        // Backup: data-id attribute
      'div.jIjQ8S',          // Parent container
      'div.T6hTMI'           // Inner wrapper
    ],

    // Title selector 
    title: [
      'div.RG5Slk',          // Primary: Product title
      'div.KzDlHZ',          // Backup
      'a[title]',            // Fallback  
      'a[href*="/p/"]'       // Last resort
    ],

    // Link selector (the item itself is a link)
    link: [
      'self',                // Special: Use the item element itself if it's <a>
      'a[href*="/p/"]',      // Product link
      'a.k7wcnx'             // Primary link class
    ],

    // Image selector
    image: [
      'img.UCc1lI',          // Primary: Product image
      'img[alt]',            // Images with alt text
      'img.DByuf4',          // Backup
      'img'                  // Fallback
    ],

    // Price selector
    price: [
      'div.hZ3P6w',          // Primary: Current price (Updated 2026)
      'div.Nx9bqj',          // Backup
      'div.Zn9tum',          // Another backup
      'div._30jeq3',         // Fallback
      'div[class*="price"]'  // Generic fallback
    ],
    
    // Original price (strikethrough)
    originalPrice: [
      'div.kRYCnD',          // Primary: Original price (Updated 2026)
      'div.yRaY8j',          // Backup
      'div._3I9_wc'          // Fallback
    ],
    
    // Rating selector
    rating: [
      'div.MKiFS6',          // Primary: Rating container  (Updated 2026)
      'div.XQDdHH',          // Backup
      'div._3LWZlK'          // Fallback
    ]
  },

  selectors: {
    title: ['span.B_NuCI', 'h1.yhB1nd'],
    price: ['div.Nx9bqj', 'div.Zn9tum'],
    originalPrice: ['div.yRaY8j'],
    image: ['img._396cs4'],
    rating: ['div.XQDdHH'],
    inStock: ['div._16FRp0']
  }
};