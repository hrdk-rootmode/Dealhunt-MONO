module.exports = {
  name: 'flipkart',
  displayName: 'Flipkart',
  baseUrl: 'https://www.flipkart.com',
  shortDomain: 'fkrt.it',
  affiliateTag: 'dealhunt123',
  weight: 9,
  enabled: true,

  urls: {
    product: [/flipkart\.com\/.*\/p\/([a-z0-9]{16})/i, 'https://www.flipkart.com/p/{id}'],
    short: [/fkrt\.it\/([a-zA-Z0-9_]+)/, 'https://fkrt.it/{id}']
  },

  selectors: {
    title: ['._2YxVmK', 'B_NuCI'],
    price: ['._30jeq3._16Jk6d', 'div._30jeq3'],
    originalPrice: ['._3I9_wc._16Jk6d'],
    image: ['._2r_T1I img', 'img._2r_T1I'],
    rating: ['._3LWZlK'],
    reviews: ['._2-RiyM'],
    inStock: ['._16FRp0', 'text._2JC05C']
  },

  trending: [
    'https://www.flipkart.com/offers-store',
    'https://www.flipkart.com/offers-list/big-billion-days'
  ]
};