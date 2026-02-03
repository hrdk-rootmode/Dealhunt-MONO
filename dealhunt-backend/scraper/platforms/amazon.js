module.exports = {
  name: 'amazon',
  displayName: 'Amazon',
  baseUrl: 'https://www.amazon.in',
  shortDomain: 'amzn.in',
  affiliateTag: 'dealhunt-21',
  weight: 10,
  enabled: true,

  urls: {
    product: [/amazon\.in\/(dp|gp\/product)\/([A-Z0-9]{10})/, 'https://www.amazon.in/dp/{id}'],
    short: [/amzn\.in\/([a-zA-Z0-9]+)/, 'https://www.amazon.in/dp/{id}']
  },

  selectors: {
    title: ['span#productTitle'],
    price: ['span.a-price-whole', '.a-price-whole'],
    originalPrice: ['span.a-price.a-text-price span.a-offscreen'],
    image: ['#imgTagWrapperId img', '#landingImage'],
    rating: ['span[data-action="acrStarsLink"] span.a-icon-alt'],
    reviews: ['span#acrCustomerReviewText'],
    inStock: ['#availability span.a-size-medium']
  },

  trending: [
    'https://www.amazon.in/gp/bestsellers',
    'https://www.amazon.in/gp/most-wished-for',
    'https://www.amazon.in/gp/new-releases'
  ],

  categoryUrls: {
    mobiles: 'https://www.amazon.in/gp/bestsellers/electronics/1805560031',
    fashion: 'https://www.amazon.in/gp/bestsellers/apparel'
  }
};