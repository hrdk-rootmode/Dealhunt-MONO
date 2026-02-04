// scripts/smart-scrape.js
require('dotenv').config();
const { fetchPage } = require('../scraper/core/fetcher');
const { parseSearch } = require('../scraper/core/parser');
const config = require('../config');
const fs = require('fs');
const healer = require('../ai/healer');

/**
 * 🔥 SMART SCRAPER WITH AUTO-HEALING
 * Usage: node scripts/smart-scrape.js <platform> <query>
 * Example: node scripts/smart-scrape.js flipkart iphone
 * 
 * This script will:
 * 1. Try to scrape with current selectors
 * 2. If it fails (0 results), automatically heal with Groq AI
 * 3. Update the platform file permanently
 * 4. Retry scraping with new selectors
 */

const PLATFORM_ARG = process.argv[2];
const QUERY_ARG = process.argv[3] || 'iphone';

if (!PLATFORM_ARG) {
    console.error('❌ Error: Platform name required!');
    console.log('Usage: node scripts/smart-scrape.js <platform> <query>');
    console.log('Example: node scripts/smart-scrape.js flipkart iphone');
    process.exit(1);
}

const run = async () => {
    // Get platform config
    const platform = config.platforms[PLATFORM_ARG];

    if (!platform) {
        console.error(`❌ Platform "${PLATFORM_ARG}" not found!`);
        console.log('Available platforms:', Object.keys(config.platforms).join(', '));
        process.exit(1);
    }

    const searchUrl = platform.searchUrl.replace('{query}', encodeURIComponent(QUERY_ARG));
    const htmlFile = `debug-${PLATFORM_ARG}.html`;

    console.log(`\n🔍 SMART SCRAPING: ${platform.displayName}`);
    console.log(`📝 Query: "${QUERY_ARG}"`);
    console.log(`🌐 URL: ${searchUrl}\n`);

    try {
        // STEP 1: Fetch HTML
        console.log('📥 Fetching page...');
        const { html } = await fetchPage(searchUrl);
        fs.writeFileSync(htmlFile, html);
        console.log(`✅ Saved HTML (${html.length} bytes) to ${htmlFile}`);

        // STEP 2: Try parsing with current selectors
        console.log('\n🧠 Parsing with current selectors...');
        let results = parseSearch(html, platform);

        console.log(`📊 Found ${results.length} items`);

        // STEP 3: Auto-heal if failed
        if (results.length === 0) {
            console.log('\n⚠️  SCRAPING FAILED! Activating AI Healer...\n');
            console.log('🤖 Sending HTML to Groq AI for analysis...');
            console.log('⏳ This takes 5-10 seconds...\n');

            const currentSelectors = platform.list || {};
            const healResult = await healer.attemptHeal(PLATFORM_ARG, html, currentSelectors);

            if (healResult.success) {
                console.log('\n✅ AI HEALING SUCCESSFUL!');
                console.log('📝 New selectors:', JSON.stringify(healResult.newSelectors, null, 2));
                console.log(`✅ Updated ${PLATFORM_ARG}.js`);

                // STEP 4: Reload config and retry
                console.log('\n🔄 Retrying with healed selectors...\n');

                // Force reload the platform config
                delete require.cache[require.resolve('../config')];
                const newConfig = require('../config');
                const newPlatform = newConfig.platforms[PLATFORM_ARG];

                results = parseSearch(html, newPlatform);
                console.log(`✅ Found ${results.length} items after healing!`);
            } else {
                console.log('\n❌ AI Healer failed to find selectors');
                console.log('💡 Check debug-' + PLATFORM_ARG + '.html manually');
                process.exit(1);
            }
        }

        // STEP 5: Display results
        if (results.length > 0) {
            console.log('\n═══════════════════════════════════════');
            console.log('🎉 SCRAPING SUCCESS!');
            console.log('═══════════════════════════════════════\n');

            results.slice(0, 5).forEach((item, i) => {
                console.log(`${i + 1}. ${item.title}`);
                console.log(`   💰 ₹${item.price} ${item.originalPrice > item.price ? `(was ₹${item.originalPrice})` : ''}`);
                console.log(`   ⭐ ${item.rating || 'N/A'}`);
                console.log(`   🔗 ${item.url}`);
                console.log('');
            });

            console.log(`📊 Total: ${results.length} products found`);
            console.log(`📁 Full HTML saved to: ${htmlFile}`);
        } else {
            console.log('\n❌ No results found even after healing');
            console.log('💡 The platform structure may have changed significantly');
        }

    } catch (err) {
        console.error('\n❌ Fatal Error:', err.message);
        console.error(err.stack);
        process.exit(1);
    }
};

// Run with proper error handling
run().catch(err => {
    console.error('❌ Unhandled Error:', err);
    process.exit(1);
});
