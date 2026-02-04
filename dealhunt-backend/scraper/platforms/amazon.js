module.exports = {
  name: 'amazon',
  displayName: 'Amazon',
  baseUrl: 'https://www.amazon.in',
  shortDomain: 'amzn.in',
  affiliateTag: 'dealhunt-21',
  weight: 10,
  enabled: true,

  searchUrl: 'https://www.amazon.in/s?k={query}',

  urls: {
    product: [/\/(dp|gp\/product)\/([A-Z0-9]{10})/, 'https://www.amazon.in/dp/{id}'],
    short: [/amzn\.in\/([a-zA-Z0-9]+)/, 'https://www.amazon.in/dp/{id}']
  },

  list: {
    item: 'div[data-component-type="s-search-result"]',
    
    // FIXED: Based on actual HTML structure
    title: ['h2'],  // Title is directly in h2
    link: ['a[href*="/dp/"]'],  // Find any link with /dp/
    image: ['img.s-image'],
    price: ['span.a-offscreen', 'span.a-price-whole'],
    originalPrice: ['span.a-price.a-text-price span.a-offscreen'],
    rating: ['span.a-icon-alt']
  },

  selectors: {
    title: ['span#productTitle', '#title'],
    price: ['span.a-price-whole', '.a-price-whole', '#priceblock_ourprice'],
    originalPrice: ['span.a-price.a-text-price span.a-offscreen', '.a-text-strike'],
    image: ['#imgTagWrapperId img', '#landingImage', '#main-image'],
    rating: ['span[data-action="acrStarsLink"] span.a-icon-alt'],
    reviews: ['span#acrCustomerReviewText'],
    inStock: ['#availability span.a-size-medium', '#availability']
  }
};