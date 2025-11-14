/**
 * Configuration loader for HomeExchange Scraper
 * Loads and validates environment variables
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Validate required environment variables
const requiredVars = [
  'HOMEEXCHANGE_EMAIL',
  'HOMEEXCHANGE_PASSWORD',
  'GOOGLE_SHEET_ID'
];

for (const varName of requiredVars) {
  if (!process.env[varName]) {
    console.error(`Missing required environment variable: ${varName}`);
    process.exit(1);
  }
}

// Warn if BrowserCloud is not configured
if (!process.env.BROWSERCLOUD_API_KEY || process.env.BROWSERCLOUD_API_KEY.trim() === '') {
  console.warn('Warning: BROWSERCLOUD_API_KEY not set. Will use local browser.');
}

export const config = {
  // HomeExchange credentials
  homeExchange: {
    email: process.env.HOMEEXCHANGE_EMAIL,
    password: process.env.HOMEEXCHANGE_PASSWORD,
    loginUrl: 'https://www.homeexchange.com/login',
    baseUrl: 'https://www.homeexchange.com'
  },

  // BrowserCloud configuration
  browserCloud: {
    apiKey: process.env.BROWSERCLOUD_API_KEY,
    endpoint: `${process.env.BROWSERCLOUD_ENDPOINT}token=${process.env.BROWSERCLOUD_API_KEY}`
  },

  // Google Sheets configuration
  googleSheets: {
    sheetId: process.env.GOOGLE_SHEET_ID,
    serviceAccountFile: process.env.GOOGLE_SERVICE_ACCOUNT_FILE || join(__dirname, 'service-account.json'),
    sheetName: process.env.GOOGLE_SHEET_TAB_NAME || 'HomeExchange Listings'
  },

  // Scraper settings
  scraper: {
    pollingIntervalMinutes: parseInt(process.env.POLLING_INTERVAL_MINUTES || '60', 10),
    searchUrls: process.env.SEARCH_URLS 
      ? process.env.SEARCH_URLS.split(',').map(url => url.trim())
      : [],
    maxRetries: 3,
    timeout: 60000, // 60 seconds
    headless: process.env.HEADLESS === 'true' ? true : false,
    takeScreenshots: process.env.TAKE_SCREENSHOTS === 'true' ? true : false
  }
};

// Validate search URLs
if (config.scraper.searchUrls.length === 0) {
  console.warn('No search URLs configured in SEARCH_URLS environment variable');
}

export default config;
