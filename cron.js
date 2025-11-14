/**
 * HomeExchange Scraper - Cron Job Entry Point
 * Designed to be called by PHP/cron - runs once and exits
 */

import HomeExchangeScraper from './scraper.js';
import GoogleSheetsManager from './googleSheets.js';
import config from './config.js';

class CronScraperApp {
  constructor() {
    this.sheetsManager = new GoogleSheetsManager();
    this.scraper = new HomeExchangeScraper(this.sheetsManager);
  }

  /**
   * Run a single scraping cycle and exit
   */
  async run() {
    console.log('\n' + '='.repeat(60));
    console.log(`Starting scrape cycle at ${new Date().toLocaleString()}`);
    console.log('='.repeat(60) + '\n');

    try {
      // Initialize Google Sheets
      await this.sheetsManager.initialize();

      // Get search URLs from Google Sheets "Searches" tab
      const searchUrls = await this.sheetsManager.getSearchUrls();
      
      if (searchUrls.length === 0) {
        console.log('No search URLs found in "Searches" sheet tab');
        process.exit(0);
      }

      console.log(`Configuration:`);
      console.log(`   - Email: ${config.homeExchange.email}`);
      console.log(`   - Search URLs from sheet: ${searchUrls.length}`);
      console.log(`   - Google Sheet ID: ${config.googleSheets.sheetId}`);
      console.log('');

      // Launch browser and login
      await this.scraper.launch();
      await this.scraper.login();

      // Scrape all searches with async sheet updates
      // Pass the search URLs from the sheet
      const allListings = await this.scraper.scrapeSearchUrls(searchUrls, true);

      if (allListings.length === 0) {
        console.log('No listings found in any search');
      } else {
        console.log('\n' + '='.repeat(60));
        console.log(`Scrape cycle completed successfully`);
        console.log(`   - Total listings found: ${allListings.length}`);
        console.log(`   - Listings synced to sheet in real-time`);
        console.log('='.repeat(60) + '\n');
      }

      // Exit successfully
      process.exit(0);

    } catch (error) {
      console.error('\n' + '='.repeat(60));
      console.error('Scrape cycle failed:', error.message);
      console.error('Stack trace:', error.stack);
      console.error('='.repeat(60) + '\n');
      
      // Take screenshot for debugging
      try {
        await this.scraper.screenshot(`error-${Date.now()}.png`);
      } catch (e) {
        console.error('Error taking screenshot:', e.message);
      }

      // Exit with error code
      process.exit(1);

    } finally {
      // Always close browser
      await this.scraper.close();
    }
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nReceived SIGINT, shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\nReceived SIGTERM, shutting down...');
  process.exit(0);
});

// Run the application
const app = new CronScraperApp();
app.run().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
