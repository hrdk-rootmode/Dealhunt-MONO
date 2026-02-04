require('dotenv').config();
const groq = require('../ai/groq');

const run = async () => {
  console.log('🤖 Testing Groq Connection...');
  try {
    const { content } = await groq.chat([
      { role: 'user', content: 'Say "Hello DealHunt" if you can hear me.' }
    ]);
    console.log('✅ Groq Response:', content);
  } catch (error) {
    console.error('❌ Groq Failed:', error.response?.data || error.message);
  }
};

run();