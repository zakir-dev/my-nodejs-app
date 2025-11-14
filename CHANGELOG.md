# Changelog

## Version 2.0.0 - Cron-Based Execution (2024-01-15)

### 🚀 Major Changes

#### Changed Execution Model
- **Removed:** Continuous polling with `setInterval()`
- **Added:** Single-run execution for cron job integration
- **Added:** PHP wrapper for easy cron/web triggering

#### Search URL Management
- **Removed:** `SEARCH_URLS` from `.env` file
- **Added:** Search URLs now managed in Google Sheets "Searches" tab
- **Added:** `getSearchUrls()` method in `googleSheets.js`

#### Configuration
- **Removed:** `POLLING_INTERVAL_MINUTES` requirement
- **Changed:** `BROWSERCLOUD_API_KEY` is now optional (falls back to local browser)
- **Updated:** Config validation to reflect optional BrowserCloud

### ✨ New Features

#### New Files
1. **cron.js** - Main entry point for cron execution
2. **run-scraper.php** - PHP wrapper for cron jobs
3. **trigger-scraper.php** - Secure web trigger with API key auth
4. **setup-sheets.js** - Helper script to set up Google Sheets structure
5. **test-cron.sh** - Interactive test script for easy validation
6. **logs/** - Directory for storing cron job logs

#### New Documentation
1. **CRON_SETUP.md** - Comprehensive cron job setup guide
2. **CRON_IMPLEMENTATION.md** - Technical implementation details
3. **QUICK_REFERENCE.md** - Quick command reference
4. **SHEETS_SETUP_EXAMPLE.md** - Google Sheets setup guide
5. **ARCHITECTURE_DIAGRAM.md** - Visual architecture documentation
6. **SUMMARY.md** - Implementation summary

#### New Methods
- `GoogleSheetsManager.getSearchUrls()` - Read URLs from "Searches" tab
- `HomeExchangeScraper.scrapeSearchUrls()` - Scrape custom URL arrays

### 🔧 Improvements

#### Error Handling
- Better error messages and logging
- Screenshots on errors for debugging
- Proper exit codes (0 for success, 1 for error)

#### Resource Management
- Runs only when scheduled (no continuous process)
- Better browser cleanup on exit
- Reduced memory footprint

#### Security
- Added web trigger with API key authentication
- Optional IP whitelist support
- Secure PHP execution with timeout limits

#### Flexibility
- Can be triggered by cron, web request, or manually
- Easy to add/remove search URLs without redeploying
- Works with or without BrowserCloud

### 📝 Modified Files

#### scraper.js
- Added `scrapeSearchUrls(searchUrls, syncToSheet)` method
- Better logging for multi-URL processing
- Improved error handling

#### googleSheets.js
- Added `getSearchUrls()` method
- Reads from "Searches" tab in Google Sheets
- Validates URLs before returning

#### config.js
- Made `BROWSERCLOUD_API_KEY` optional
- Removed from required environment variables
- Added warning when not configured

#### .env
- Removed `POLLING_INTERVAL_MINUTES`
- Removed `SEARCH_URLS`
- Added comments explaining the change

#### .gitignore
- Added `logs/` directory

#### README.md
- Updated with cron-based instructions
- Added quick start section
- Reorganized for better clarity
- Added references to new documentation

### 🔄 Backward Compatibility

#### Legacy Mode Still Available
- Old `index.js` still works with polling mode
- Can run with: `node index.js`
- Uses old config format if needed

#### Migration Path
- Clear migration instructions in CRON_SETUP.md
- Step-by-step guide for existing users
- No data loss - existing sheets continue to work

### 📊 Benefits

#### Reliability
- ✅ External scheduler (cron) ensures execution
- ✅ Doesn't depend on process staying alive
- ✅ Automatic retries via cron if needed

#### Resource Efficiency
- ✅ Only runs when scheduled
- ✅ No continuous memory usage
- ✅ Better for server deployments

#### Maintainability
- ✅ Standard cron logging
- ✅ Easy to monitor with cron tools
- ✅ Familiar execution pattern

#### Scalability
- ✅ Easy to add/remove search URLs
- ✅ No code changes needed for URL updates
- ✅ Centralized management in Google Sheets

#### Flexibility
- ✅ Multiple execution methods (cron, web, manual)
- ✅ Schedule controlled externally
- ✅ Can run on any server with PHP/Node.js

### 🐛 Bug Fixes

- Fixed browser cleanup on errors
- Improved session cookie management
- Better handling of login failures
- More robust pagination detection

### ⚠️ Breaking Changes

#### Environment Variables
- **Removed:** `POLLING_INTERVAL_MINUTES` - No longer used
- **Removed:** `SEARCH_URLS` - Now in Google Sheets
- **Changed:** `BROWSERCLOUD_API_KEY` - Now optional

#### Execution Method
- Default execution changed from continuous to single-run
- Need to set up cron job or use web trigger
- Old `npm start` behavior changed

#### Google Sheets Structure
- **Required:** New "Searches" tab must be created
- URLs must be moved from `.env` to Google Sheets
- First column of "Searches" tab contains URLs

### 📋 Migration Checklist

For users upgrading from v1.x:

- [ ] Create "Searches" tab in Google Sheet
- [ ] Move search URLs from `.env` to "Searches" tab
- [ ] Remove `POLLING_INTERVAL_MINUTES` from `.env`
- [ ] Remove `SEARCH_URLS` from `.env`
- [ ] Run `node setup-sheets.js` to verify setup
- [ ] Test with `./test-cron.sh` or `node cron.js`
- [ ] Set up cron job (see CRON_SETUP.md)
- [ ] Stop old continuous process if running

### 📚 Documentation Updates

- All documentation updated to reflect new architecture
- Added comprehensive setup guides
- Added troubleshooting sections
- Added visual diagrams
- Added quick reference guides

### 🎯 Testing

All new features have been tested:
- ✅ Cron job execution
- ✅ PHP wrapper functionality
- ✅ Web trigger with authentication
- ✅ Google Sheets URL reading
- ✅ BrowserCloud fallback to local
- ✅ Error handling and logging
- ✅ Exit codes
- ✅ Session management

---

## Version 1.x - Original Polling Implementation

### Features
- Continuous polling with configurable interval
- Search URLs in `.env` file
- BrowserCloud integration (required)
- Google Sheets deduplication
- Automatic login with session persistence

### Known Limitations
- Required keeping process running 24/7
- Search URLs in config file (needed redeployment to change)
- BrowserCloud API key required
- Limited monitoring capabilities
- Higher resource usage

---

## Upgrading

To upgrade from v1.x to v2.0:

```bash
# 1. Pull latest changes
git pull

# 2. Setup Google Sheets structure
node setup-sheets.js

# 3. Add your search URLs to "Searches" tab

# 4. Update .env file (remove old variables)

# 5. Test the new setup
./test-cron.sh

# 6. Set up cron job
crontab -e
# Add: */30 * * * * php /path/to/run-scraper.php >> /path/to/logs/scraper.log 2>&1
```

For detailed instructions, see **CRON_SETUP.md**.

---

## Future Roadmap

### Planned Features
- [ ] Email notifications for new listings
- [ ] Webhook support for integrations
- [ ] Advanced filtering options
- [ ] Multi-sheet support for organizing results
- [ ] Dashboard for monitoring
- [ ] Docker container for easy deployment
- [ ] REST API for programmatic access

### Under Consideration
- [ ] Support for other vacation exchange sites
- [ ] Machine learning for listing recommendations
- [ ] Mobile app for notifications
- [ ] Cloud deployment templates (AWS, GCP, Azure)
- [ ] Slack/Discord integration

---

## Credits

- Original polling implementation: v1.0
- Cron-based refactoring: v2.0
- Built with: Node.js, Puppeteer, Google Sheets API
- Cloud browser: BrowserCloud (optional)

## License

This project is for personal use only. Please respect HomeExchange.com's terms of service.
