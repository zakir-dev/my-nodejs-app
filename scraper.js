/**
 * HomeExchange Scraper Module
 * Handles browser automation, login, and listing extraction
 */

import puppeteer from 'puppeteer-core';
import config from './config.js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const COOKIES_FILE = join(__dirname, '.homeexchange-cookies.json');

class HomeExchangeScraper {
  constructor(sheetsManager = null) {
    this.browser = null;
    this.page = null;
    this.isLoggedIn = false;
    this.sheetsManager = sheetsManager;
  }

  /**
   * Check if we have valid session cookies
   */
  async hasValidSession() {
    if (!fs.existsSync(COOKIES_FILE)) {
      return false;
    }

    try {
      const cookiesString = fs.readFileSync(COOKIES_FILE, 'utf8');
      const cookies = JSON.parse(cookiesString);
      
      // Check if cookies are expired (valid for 7 days)
      const savedTime = cookies.timestamp || 0;
      const now = Date.now();
      const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
      
      if (now - savedTime > sevenDaysInMs) {
        console.log('   Session cookies expired, need to login again');
        return false;
      }

      // Load cookies into the page
      await this.page.setCookie(...cookies.cookies);
      console.log('   Loaded saved session cookies');
      return true;
    } catch (error) {
      console.log('   Error loading cookies:', error.message);
      return false;
    }
  }

  /**
   * Save session cookies after successful login
   */
  async saveSession() {
    try {
      const cookies = await this.page.cookies();
      const sessionData = {
        cookies: cookies,
        timestamp: Date.now()
      };
      fs.writeFileSync(COOKIES_FILE, JSON.stringify(sessionData, null, 2));
      console.log('   Session saved for future use');
    } catch (error) {
      console.log('   Warning: Could not save session:', error.message);
    }
  }

  /**
   * Launch browser - uses BrowserCloud if available, otherwise local browser
   */
  async launch() {
    try {
      // Try BrowserCloud first if API key is configured
      if (config.browserCloud.apiKey && config.browserCloud.apiKey !== '') {
        console.log('Launching browser via BrowserCloud...');
        try {
          this.browser = await puppeteer.connect({
            browserWSEndpoint: config.browserCloud.endpoint,
          });
          console.log(' Connected to BrowserCloud');
        } catch (cloudError) {
          console.log(' BrowserCloud connection failed, falling back to local browser...');
          console.log('   Error:', cloudError.message);
          this.browser = null;
        }
      }

      // Fallback to local browser if BrowserCloud fails or not configured
      if (!this.browser) {
        console.log(' Launching local browser...');
        
        // Try to import puppeteer (full version)
        let puppeteerFull;
        try {
          puppeteerFull = await import('puppeteer');
          this.browser = await puppeteerFull.default.launch({
            headless: config.scraper.headless, // Use config setting
            args: [
              '--no-sandbox',
              '--disable-setuid-sandbox',
              '--disable-dev-shm-usage',
              '--disable-accelerated-2d-canvas',
              '--disable-gpu',
              '--disable-blink-features=AutomationControlled',
              '--disable-features=IsolateOrigins,site-per-process',
              '--window-size=1920,1080'
            ],
            ignoreHTTPSErrors: true,
            defaultViewport: null
          });
          console.log(' Local browser launched successfully');
        } catch (puppeteerError) {
          throw new Error('Local browser launch failed. Please install puppeteer: npm install puppeteer');
        }
      }

      this.page = await this.browser.newPage();
      
      // Handle page crashes
      this.page.on('error', (error) => {
        console.error(' Page crashed:', error.message);
      });
      
      this.page.on('pageerror', (error) => {
        console.error('  Page error:', error.message);
      });
      
      // Set viewport for consistent rendering
      await this.page.setViewport({ width: 1920, height: 1080 });
      
      // Set user agent and other evasion techniques
      await this.page.setUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      );
      
      // Remove webdriver flag and other automation indicators
      await this.page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'webdriver', {
          get: () => false
        });
        
        // Mock plugins to look more like a real browser
        Object.defineProperty(navigator, 'plugins', {
          get: () => [1, 2, 3, 4, 5]
        });
        
        // Mock languages
        Object.defineProperty(navigator, 'languages', {
          get: () => ['en-US', 'en']
        });
      });

      console.log(' Browser launched successfully');
      
      return true;
    } catch (error) {
      console.error(' Failed to launch browser:', error.message);
      throw error;
    }
  }

  /**
   * Login to HomeExchange.com
   */
  async login() {
    try {
      console.log(' Logging into HomeExchange.com...');
      
      // Check if page is still active
      if (!this.page || this.page.isClosed()) {
        throw new Error('Page is closed or not initialized');
      }
      
      // Check if we have valid cookies before loading page
      const hasSavedCookies = await this.hasValidSession();
      
      // Navigate to the site with retry logic
      let retries = 3;
      let navigationSuccess = false;
      
      while (retries > 0 && !navigationSuccess) {
        try {
          await this.page.goto(config.homeExchange.baseUrl, {
            waitUntil: 'domcontentloaded',
          });
          navigationSuccess = true;
        } catch (navError) {
          retries--;
          console.log(`   Navigation attempt failed, retries left: ${retries}`);
          if (retries === 0) throw navError;
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
      
      // Wait for page to settle
      await new Promise(resolve => setTimeout(resolve, 5000));

      // If we had saved cookies, check if we're logged in
      if (hasSavedCookies) {
        console.log('   Verifying saved session...');
        
        // Check multiple indicators that we're logged in
        const isLoggedIn = await this.page.evaluate(() => {
          // Check if signin button is NOT present (means we're logged in)
          const hasNoSignin = !document.querySelector('#signin');
          
          // Check for user menu or profile indicators
          const hasUserMenu = !!(
            document.querySelector('[class*="user-menu"]') ||
            document.querySelector('[class*="profile"]') ||
            document.querySelector('a[href*="/profile"]') ||
            document.querySelector('a[href*="/account"]')
          );
          
          // Check if we're NOT on login page
          const notOnLoginPage = !window.location.href.includes('/login');
          
          return hasNoSignin || hasUserMenu || notOnLoginPage;
        });
        
        if (isLoggedIn) {
          this.isLoggedIn = true;
          console.log(' Logged in using saved session');
          return true;
        }
        console.log('   Saved session invalid, logging in fresh...');
      }

      // Wait for and click the signin button
      console.log('   Looking for signin button...');
      try {
        await this.page.waitForSelector('#signin', {
          timeout: 15000
        });
        
        console.log('   Clicking signin button...');
        await this.page.click('#signin');
      } catch (signinError) {
        console.log('   Signin button not found - checking if already logged in...');
        
        // Maybe we're already logged in? Check again
        const isAlreadyLoggedIn = await this.page.evaluate(() => {
          // Check for indicators we're logged in
          const hasUserMenu = !!(
            document.querySelector('[class*="user-menu"]') ||
            document.querySelector('[class*="profile"]') ||
            document.querySelector('a[href*="/profile"]') ||
            document.querySelector('a[href*="/account"]')
          );
          
          const notOnLoginPage = !window.location.href.includes('/login');
          
          return hasUserMenu || notOnLoginPage;
        });
        
        if (isAlreadyLoggedIn) {
          this.isLoggedIn = true;
          console.log(' Already logged in (no signin button needed)');
          return true;
        }
        
        // Not logged in and no signin button - something is wrong
        await this.page.screenshot({ path: `signin-not-found-${Date.now()}.png`, fullPage: true });
        throw new Error('Signin button not found and not logged in');
      }

      // Wait for modal/dialog to appear with generous timeout
      console.log('   Waiting for login modal...');
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Wait for login form inside the modal with multiple selectors
      console.log('   Waiting for login form...');
      try {
        await this.page.waitForSelector('input[type="email"], input[name="email"], input[id*="email"]', {
          visible: true,
          timeout: 20000
        });
      } catch (e) {
        // Take screenshot for debugging
        await this.page.screenshot({ path: `login-modal-debug-${Date.now()}.png`, fullPage: true });
        throw new Error('Login form did not appear in modal');
      }

      console.log('   Filling in credentials...');

      // Clear and fill in email
      await this.page.click('input[type="email"], input[name="email"]', { clickCount: 3 });
      await this.page.type('input[type="email"], input[name="email"]', config.homeExchange.email, {
        delay: 50
      });

      // Wait a bit between fields
      await new Promise(resolve => setTimeout(resolve, 500));

      // Clear and fill in password
      await this.page.click('input[type="password"], input[name="password"]', { clickCount: 3 });
      await this.page.type('input[type="password"], input[name="password"]', config.homeExchange.password, {
        delay: 50
      });

      // Wait before submitting
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Click the submit button inside the modal to authenticate
      console.log('   Clicking submit button to authenticate...');
      
      // Wait for the submit button inside the login modal to be visible
      await this.page.waitForSelector('.modal-login button[type="submit"], .modal-dialog button[type="submit"]', {
        visible: true,
        timeout: 10000
      });
      
      // Use evaluate to click the submit button specifically in the modal-login
      await this.page.evaluate(() => {
        // Target the submit button inside the modal-login modal-dialog
        const modal = document.querySelector('.modal-login.modal-dialog') || document.querySelector('.modal-login');
        if (modal) {
          const submitButton = modal.querySelector('button[type="submit"]');
          if (submitButton) {
            submitButton.click();
            return true;
          }
        }
        // Fallback: try to find any submit button in a visible modal
        const visibleSubmit = document.querySelector('.modal:not([style*="display: none"]) button[type="submit"]');
        if (visibleSubmit) {
          visibleSubmit.click();
          return true;
        }
        return false;
      });
      
      // Wait for authentication to complete and modal to close
      console.log('   Waiting for authentication...');
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Additional verification wait
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Check if page is still active before verification
      if (this.page.isClosed()) {
        throw new Error('Page closed during login process');
      }
      
      const isSuccess = await this.page.evaluate(() => {
        // Check for elements that only appear when logged in
        return !window.location.href.includes('/login') && 
               !document.querySelector('.login-error');
      });

      if (!isSuccess) {
        throw new Error('Login verification failed');
      }

      this.isLoggedIn = true;
      console.log(' Successfully logged in');
      
      // Save session cookies for next time
      await this.saveSession();
      
      return true;
    } catch (error) {
      console.error(' Login failed:', error.message);

      // Try to take a screenshot if page is still available
      try {
        if (this.page && !this.page.isClosed()) {
          await this.page.screenshot({ path: `login-error-${Date.now()}.png`, fullPage: true });
          console.log('   Error screenshot saved');
        }
      } catch (screenshotError) {
        // Ignore screenshot errors
      }
      
      throw error;
    }
  }

  /**
   * Extract listings from current page
   * @returns {Array} Array of listing objects from current page
   */
  async extractListingsFromCurrentPage() {
    return await this.page.evaluate(() => {
      const results = [];
      
      // Navigate through the nested structure:
      // .main-results > multiple div._columns_10k0l_29 > div (each listing)
      const mainResults = document.querySelector('.main-results');
      if (!mainResults) {
        console.log('main-results container not found');
        return results;
      }
      
      // Find ALL columns containers with the specific class pattern
      const columnsContainers = mainResults.querySelectorAll('[class*="columns"]');
      if (!columnsContainers || columnsContainers.length === 0) {
        console.log('No columns containers found');
        return results;
      }
      
      console.log(`Found ${columnsContainers.length} columns containers`);
      
      // Collect all listing cards from all columns containers
      let allListingCards = [];
      columnsContainers.forEach((container, containerIndex) => {
        const cards = container.querySelectorAll(':scope > div');
        console.log(`Container ${containerIndex}: ${cards.length} listings`);
        allListingCards.push(...Array.from(cards));
      });
      
      console.log(`Total listing cards found: ${allListingCards.length}`);

      allListingCards.forEach((card, index) => {
        try {
          // Extract link - look for any anchor tag with href
          const linkEl = card.querySelector('a[href*="/home/"], a[href*="/listing/"], a[href]');
          if (!linkEl) {
            console.log(`Card ${index}: No link found`);
            return;
          }
          
          const relativeLink = linkEl.getAttribute('href');
          const link = relativeLink.startsWith('http') 
            ? relativeLink 
            : `https://www.homeexchange.com${relativeLink}`;

          // Only process if it's a valid homeexchange listing link
          if (!link.includes('homeexchange.com')) {
            return;
          }

          // Extract title from the title-container div
          const titleContainer = card.querySelector('._title-container_1s6y9_29, [class*="title-container"]');
          const titleEl = titleContainer ? titleContainer.querySelector('h3') : null;
          const title = titleEl ? titleEl.textContent.trim() : 'No title';

          // Extract location - look for location indicators or just get text from spans/divs
          const locationEl = card.querySelector('[class*="location"], [class*="Location"], [class*="city"], [class*="City"]');
          let location = locationEl ? locationEl.textContent.trim() : '';
          
          // If no location found, try to extract from any text in the card
          if (!location) {
            const allText = card.textContent.trim();
            // Take first 100 chars as potential location info
            location = allText.substring(0, 100).replace(/\s+/g, ' ');
          }

          results.push({
            title: title,
            location: location || 'No location',
            link: link,
            timestamp: new Date().toISOString()
          });
        } catch (err) {
          console.error('Error parsing listing card:', err);
        }
      });

      return results;
    });
  }

  /**
   * Check if Next button exists and is enabled
   * @returns {boolean} True if Next button is available
   */
  async hasNextPage() {
    return await this.page.evaluate(() => {
      const paginationContainer = document.querySelector('.pagination-container');
      if (!paginationContainer) {
        return false;
      }
      
      const nextButton = paginationContainer.querySelector('button[aria-label="Next"]');
      if (!nextButton) {
        return false;
      }
      
      // Check if button is disabled
      return !nextButton.disabled && !nextButton.hasAttribute('disabled');
    });
  }

  /**
   * Click the Next button to go to next page
   */
  async clickNextPage() {
    try {
      await this.page.evaluate(() => {
        const paginationContainer = document.querySelector('.pagination-container');
        if (paginationContainer) {
          const nextButton = paginationContainer.querySelector('button[aria-label="Next"]');
          if (nextButton && !nextButton.disabled) {
            nextButton.click();
          }
        }
      });
      
      // Wait for navigation and new content to load
    //   await new Promise(resolve => setTimeout(resolve, 10000));
      
      // Wait for listings to appear
      await this.page.waitForSelector('.main-results', {
        timeout: 15000
      }).catch(() => {
        console.log('   Warning: .main-results not found after pagination');
      });
      
      // Additional wait for content to fully load
    //   await new Promise(resolve => setTimeout(resolve, 3000));
      
      return true;
    } catch (error) {
      console.log('   Error clicking Next button:', error.message);
      return false;
    }
  }

  /**
   * Extract listings from a search results page
   * @param {string} searchUrl - The search URL to scrape
   * @param {Function} onPageScraped - Optional callback called after each page is scraped
   * @returns {Array} Array of listing objects
   */
  async scrapeSearchResults(searchUrl, onPageScraped = null) {
    try {
      console.log(`🔍 Scraping: ${searchUrl}`);
      
      await this.page.goto(searchUrl, {
        waitUntil: 'networkidle2',
        timeout: config.scraper.timeout
      });

      // Wait for listings to load
      await new Promise(resolve => setTimeout(resolve, 10000));

      // Debug: Take a screenshot to see what we're working with
      if (config.scraper.takeScreenshots) {
        await this.page.screenshot({ path: `search-results-${Date.now()}.png`, fullPage: true });
        console.log('   Debug: Screenshot saved');
      }

      // Debug: Log page info
      const pageInfo = await this.page.evaluate(() => {
        return {
          url: window.location.href,
          title: document.title,
          bodyLength: document.body ? document.body.innerHTML.length : 0
        };
      });
      console.log('   Debug: Page info:', pageInfo);

      const allListings = [];
      let currentPage = 1;
      let hasMore = true;

      // Scrape all pages with pagination
      while (hasMore) {
        console.log(`   Scraping page ${currentPage}...`);
        
        // Extract listings from current page
        const pageListings = await this.extractListingsFromCurrentPage();
        console.log(`   Found ${pageListings.length} listings on page ${currentPage}`);
        
        allListings.push(...pageListings);

        // Call the callback with page listings if provided (for async sheet updates)
        if (onPageScraped && pageListings.length > 0) {
          try {
            await onPageScraped(pageListings, currentPage);
          } catch (callbackError) {
            console.error(`   Warning: Page callback failed:`, callbackError.message);
          }
        }

        // Check if there's a next page
        const hasNextPage = await this.hasNextPage();
        
        if (hasNextPage) {
          console.log(`   Next page available, navigating...`);
          const clicked = await this.clickNextPage();
          
          if (clicked) {
            currentPage++;
            // Take screenshot of new page for debugging
            if (config.scraper.takeScreenshots) {
              await this.page.screenshot({ path: `search-results-page${currentPage}-${Date.now()}.png`, fullPage: true });
            }
          } else {
            hasMore = false;
          }
        } else {
          console.log(`   No more pages available`);
          hasMore = false;
        }

        // Safety limit to prevent infinite loops
        // if (currentPage > 50) {
        //   console.log(`   Reached page limit (50), stopping pagination`);
        //   hasMore = false;
        // }
      }

      console.log(` Extracted ${allListings.length} listings from ${currentPage} page(s)`);
      
      return allListings;
    } catch (error) {
      console.error(` Error scraping ${searchUrl}:`, error.message);
      return [];
    }
  }

  /**
   * Scrape all configured search URLs
   * @param {boolean} syncToSheet - If true, adds listings to sheet after each page
   * @returns {Array} Combined array of all listings
   */
  async scrapeAllSearches(syncToSheet = false) {
    if (!this.isLoggedIn) {
        // try to login first
        await this.login();
    //   throw new Error('Must be logged in before scraping');
    }

    const allListings = [];
    const searchUrls = config.scraper.searchUrls;

    console.log(` Scraping ${searchUrls.length} search URL(s)...`);

    // Define callback for async sheet updates if enabled
    const onPageScraped = syncToSheet && this.sheetsManager 
      ? async (pageListings, pageNumber) => {
          console.log(`   → Adding page ${pageNumber} listings to sheet...`);
          const addedCount = await this.sheetsManager.addNewListings(pageListings);
          console.log(`   ✓ Added ${addedCount} new listings to sheet`);
        }
      : null;

    for (const url of searchUrls) {
      try {
        const listings = await this.scrapeSearchResults(url, onPageScraped);
        allListings.push(...listings);
        
        // Small delay between searches to be polite
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(` Failed to scrape ${url}:`, error.message);
      }
    }

    console.log(` Total listings scraped: ${allListings.length}`);

    return allListings;
  }

  /**
   * Scrape custom search URLs (used by cron job)
   * @param {Array<string>} searchUrls - Array of search URLs to scrape
   * @param {boolean} syncToSheet - If true, adds listings to sheet after each page
   * @returns {Array} Combined array of all listings
   */
  async scrapeSearchUrls(searchUrls, syncToSheet = false) {
    if (!this.isLoggedIn) {
        // try to login first
        await this.login();
    }

    const allListings = [];

    console.log(` Scraping ${searchUrls.length} search URL(s) from Google Sheets...`);

    // Define callback for async sheet updates if enabled
    const onPageScraped = syncToSheet && this.sheetsManager 
      ? async (pageListings, pageNumber) => {
          console.log(`   → Adding page ${pageNumber} listings to sheet...`);
          const addedCount = await this.sheetsManager.addNewListings(pageListings);
          console.log(`   ✓ Added ${addedCount} new listings to sheet`);
        }
      : null;

    for (let i = 0; i < searchUrls.length; i++) {
      const url = searchUrls[i];
      try {
        console.log(`\nProcessing search ${i + 1}/${searchUrls.length}`);
        const listings = await this.scrapeSearchResults(url, onPageScraped);
        allListings.push(...listings);
        
        // Small delay between searches to be polite
        if (i < searchUrls.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      } catch (error) {
        console.error(` Failed to scrape ${url}:`, error.message);
      }
    }

    console.log(`\n Total listings scraped: ${allListings.length}`);

    return allListings;
  }

  /**
   * Take a screenshot for debugging
   */
  async screenshot(filename = 'screenshot.png') {
    if (this.page) {
      await this.page.screenshot({ path: filename, fullPage: true });
      console.log(` Screenshot saved: ${filename}`);
    }
  }

  /**
   * Close browser and cleanup
   */
  async close() {
    try {
      if (this.page && !this.page.isClosed()) {
        await this.page.close().catch(err => {
          console.log('   Warning: Error closing page:', err.message);
        });
      }
      if (this.browser) {
        // Check if browser is still connected
        const isConnected = this.browser.isConnected ? this.browser.isConnected() : true;
        
        if (isConnected) {
          // Use close() for local browser, disconnect() for remote
          if (this.browser.disconnect && typeof this.browser.disconnect === 'function') {
            await this.browser.disconnect();
          } else if (this.browser.close && typeof this.browser.close === 'function') {
            await this.browser.close();
          }
        }
      }
      console.log(' Browser closed');
    } catch (error) {
      console.error(' Error closing browser:', error.message);
    }
  }
}

export default HomeExchangeScraper;
