// AUTO LOADS EVERY PLATFORM FILE IN THIS FOLDER
const fs = require('fs');
const path = require('path');

const platformFiles = fs.readdirSync(__dirname).filter(f => 
  f.endsWith('.js') && f !== 'index.js'
);

const platforms = {};

platformFiles.forEach(file => {
  const config = require(path.join(__dirname, file));
  platforms[config.name] = {
    ...config,
    enabled: config.enabled !== false,
    sourceFile: file,
    healAttempts: 0,
    lastHealed: null,
    status: 'healthy' // healthy | healing | broken
  };
});

console.log(`[Dynasty Engine] Loaded ${platformFiles.length} platforms:`, Object.keys(platforms));

module.exports = platforms;