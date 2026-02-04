const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const logger = require('../core/logger');
const { healthCheck } = require('../core/health');
const config = require('../config');
const searchRoute = require('./routes/search');
const userRoute = require('./routes/user');
const wishlistRoute = require('./routes/wishlist');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', async (req, res) => {
  const health = await healthCheck();
  res.status(health.status === 'healthy' ? 200 : 503).json(health);
});

app.use('/api/search', searchRoute);


app.get('/', (req, res) => {
  res.json({ message: 'DealHunt V5.0 Dynasty Edition is ALIVE ❤️‍🔥' });
});

app.use('/api/user', userRoute);
app.use('/api/wishlist', wishlistRoute);

const PORT = config.port;
app.listen(PORT, () => {
  logger.info(`DealHunt Dynasty API running on port ${PORT}`);
  logger.info(`Health: http://localhost:${PORT}/api/health`);
});