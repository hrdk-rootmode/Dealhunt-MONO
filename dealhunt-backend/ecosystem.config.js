module.exports = {
  apps: [
    {
      name: 'dealhunt-api',
      script: 'api/server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '350M',
      env: { NODE_ENV: 'development', PORT: 3000 },
      env_production: { NODE_ENV: 'production', PORT: 3000 }
    },
    { name: 'scraper-worker', script: 'workers/scraper-worker.js', instances: 1, autorestart: true },
    { name: 'alert-worker', script: 'workers/alert-worker.js', instances: 1, autorestart: true },
    { name: 'ttl-worker', script: 'workers/ttl-worker.js', instances: 1, autorestart: true },
    { name: 'refresh-worker', script: 'workers/refresh-worker.js', instances: 1, autorestart: true }
  ]
};