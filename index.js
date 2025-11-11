/**
 * HomeExchange Scraper - Main Entry Point
 * Orchestrates scraping, deduplication, and Google Sheets updates
 */

import HomeExchangeScraper from './scraper.js';
import GoogleSheetsManager from './googleSheets.js';
import config from './config.js';

class ScraperApp {
  constructor() {
    this.sheetsManager = new GoogleSheetsManager();
    this.scraper = new HomeExchangeScraper(this.sheetsManager);
    this.isRunning = false;
  }

  /**
   * Run a single scraping cycle
   */
  async runScrape() {
    console.log('\n' + '='.repeat(60));
    console.log(`Starting scrape cycle at ${new Date().toLocaleString()}`);
    console.log('='.repeat(60) + '\n');

    let browser = null;

    try {
      // Launch browser and login
      await this.scraper.launch();
      await this.scraper.login();

      // Scrape all configured searches with async sheet updates
      // syncToSheet = true means listings are added to sheet after each page
      const allListings = await this.scraper.scrapeAllSearches(true);

      if (allListings.length === 0) {
        console.log('No listings found in any search');
        return;
      }

      console.log('\n' + '='.repeat(60));
      console.log(`Scrape cycle completed`);
      console.log(`   - Total listings found: ${allListings.length}`);
      console.log(`   - Listings synced to sheet in real-time`);
      console.log('='.repeat(60) + '\n');

    } catch (error) {
      console.error('\n' + '='.repeat(60));
      console.error('Scrape cycle failed:', error.message);
      console.error('='.repeat(60) + '\n');
      
      // Take screenshot for debugging
      try {
        await this.scraper.screenshot(`error-${Date.now()}.png`);
      } catch (e) {
        // Ignore screenshot errors
        console.error('Error taking screenshot:', e.message);
      }
    } finally {
      // Always close browser
      await this.scraper.close();
    }
  }

  /**
   * Start the scraper with continuous polling
   */
  async start() {
    console.log('\n' + 'HomeExchange Scraper Starting...\n');
    
    try {
      // Initialize Google Sheets
      await this.sheetsManager.initialize();

      // Show configuration
      console.log('Configuration:');
      console.log(`   - Email: ${config.homeExchange.email}`);
      console.log(`   - Search URLs: ${config.scraper.searchUrls.length}`);
      console.log(`   - Polling Interval: ${config.scraper.pollingIntervalMinutes} minutes`);
      console.log(`   - Google Sheet ID: ${config.googleSheets.sheetId}`);
      console.log('');

      // Validate search URLs
      if (config.scraper.searchUrls.length === 0) {
        throw new Error('No search URLs configured. Please add SEARCH_URLS to .env file');
      }

      this.isRunning = true;

      // Run first scrape immediately
      await this.runScrape();

      // Schedule subsequent scrapes
      const intervalMs = config.scraper.pollingIntervalMinutes * 60 * 1000;

      console.log(`Scheduled to run every ${config.scraper.pollingIntervalMinutes} minutes`);
      console.log('   Press Ctrl+C to stop\n');

      setInterval(async () => {
        if (this.isRunning) {
          await this.runScrape();
        }
      }, intervalMs);

    } catch (error) {
      console.error('Failed to start scraper:', error.message);
      process.exit(1);
    }
  }

  /**
   * Stop the scraper
   */
  stop() {
    console.log('\nStopping scraper...');
    this.isRunning = false;
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nReceived SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\nReceived SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Start the application
const app = new ScraperApp();
app.start().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
