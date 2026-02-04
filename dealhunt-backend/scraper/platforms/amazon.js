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

  categories: {
    mobiles: 'https://www.amazon.in/gp/bestsellers/electronics/1389401031',
    laptops: 'https://www.amazon.in/gp/bestsellers/computers/1375424031',
    audio: 'https://www.amazon.in/gp/bestsellers/electronics/1389403031',
    wearables: 'https://www.amazon.in/gp/bestsellers/electronics/1968024031'
  },

  list: {
    // UPDATED: Now supports BOTH Search Pages AND Bestseller Pages
    item: [
      'div#gridItemRoot',             // Bestseller Grid Item (Priority 1)
      'div.zg-grid-general-faceout',  // Bestseller Faceout (Priority 2)
      'div.s-result-item[data-component-type="s-search-result"]', // Search Result
      'li.a-carousel-card'            // Carousel Item
    ],

    title: [
      'div._cDEzb_p13n-sc-css-line-clamp-3_g3dy1', // New Bestseller Title Class (2024/25)
      'div.p13n-sc-truncate',                      // Old Bestseller Title
      'a.a-link-normal span div',                  // Generic Bestseller Text
      'span.a-text-normal',                        // Search Title
      'h2 a span'                                  // Standard Title
    ],

    link: [
      'a.a-link-normal',                           // Bestseller Link
      'a[href*="/dp/"]'                            // Universal fallback
    ],

    image: [
      'img.a-dynamic-image',                       // Bestseller Image
      'img.s-image'                                // Search Image
    ],

    price: [
      'span._cDEzb_p13n-sc-price_3mJ9Z',           // New Bestseller Price Class
      'span.p13n-sc-price',                        // Old Bestseller Price
      'span.a-price-whole',                        // Search Price
      'span.a-offscreen'                           // Hidden Price
    ],

    originalPrice: [
      'span.a-text-strike',
      'span.a-text-price span.a-offscreen'
    ],

    rating: [
      'span.a-icon-alt'
    ]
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