# HomeExchange.com Scraper

A production-ready headless browser scraper that monitors HomeExchange.com for new listings, authenticates securely, and stores results in Google Sheets. **Now optimized for cron job execution with search URLs managed in Google Sheets!**

## 🎯 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure .env file (see Setup Instructions)

# 3. Setup Google Sheets
node setup-sheets.js

# 4. Test the scraper
./test-cron.sh

# 5. Set up cron job (see CRON_SETUP.md)
```

## ✨ Features

✅ **Cron-Based Execution** - Run on schedule, no continuous process needed  
✅ **Automated Authentication** - Logs into HomeExchange.com and maintains session  
✅ **Multiple Search Support** - Configure unlimited search URLs in Google Sheets  
✅ **Smart Deduplication** - Only adds new listings to Google Sheets  
✅ **BrowserCloud Integration** - Runs on managed cloud browser infrastructure (optional)  
✅ **PHP Cron Wrapper** - Easy integration with server cron jobs  
✅ **Web Trigger Support** - Can also be triggered via HTTP request  
✅ **Error Recovery** - Automatic retries and screenshot debugging  
✅ **Clean Code** - Well-commented and maintainable

## 🆕 What's New (Cron Mode)

This scraper has been refactored for **cron-based execution**:

- ✅ **No polling interval** - Runs once when triggered
- ✅ **Search URLs in Google Sheets** - Manage URLs in "Searches" tab
- ✅ **PHP wrapper included** - Easy cron job integration
- ✅ **Web trigger available** - HTTP endpoint with API key auth
- ✅ **Better resource usage** - Only runs when scheduled

📖 **See [CRON_IMPLEMENTATION.md](CRON_IMPLEMENTATION.md) for full details**  
📖 **See [QUICK_REFERENCE.md](QUICK_REFERENCE.md) for commands**

## 📋 Prerequisites

1. **Node.js** - [Download here](https://nodejs.org/en/download)
2. **PHP** (optional) - For cron wrapper (usually pre-installed on servers)
3. **BrowserCloud Account** (optional) - [Sign up here](https://www.browsercloud.io/) - Falls back to local browser if not configured
4. **Google Cloud Service Account** - For Google Sheets API access
5. **HomeExchange Account** - Active subscription required

---

## Setup Instructions

### 1. Clone or Download This Project

```bash
cd "path/to/your/projects/folder"
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure BrowserCloud

#### Get Your API Key:
1. Log into [BrowserCloud](https://www.browsercloud.io/app) with:
   - Email: `ronan.gouello@gmail.com`
   - Password: `hYfryx-jarhy7-neqqiv`
2. Go to **Settings** → **API Keys**
3. Copy your API key

### 4. Set Up Google Sheets

#### A. Create a Google Sheet:
1. Create a new Google Sheet: [sheets.google.com](https://sheets.google.com)
2. Name it "HomeExchange Listings" (or any name)
3. Create a sheet/tab named **"Listings"** (this is important!)
4. Note the Sheet ID from the URL: 
   ```
   https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit
   ```

#### B. Create a Service Account:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or use existing)
3. Enable **Google Sheets API**:
   - Go to "APIs & Services" → "Enable APIs and Services"
   - Search for "Google Sheets API" → Enable it
4. Create Service Account:
   - Go to "IAM & Admin" → "Service Accounts"
   - Click "Create Service Account"
   - Name it "homeexchange-scraper"
   - Click "Create and Continue"
   - Role: Select "Editor" → Continue
   - Click "Done"
5. Create Key:
   - Click on the service account you just created
   - Go to "Keys" tab
   - "Add Key" → "Create New Key" → JSON
   - Download the JSON file
6. **Save this file as `service-account.json`** in the project folder

#### C. Share Your Sheet:
1. Open your Google Sheet
2. Click "Share"
3. Add the service account email (found in `service-account.json` as `client_email`)
4. Give it **Editor** permissions
5. Click "Send"

### 5. Configure Environment Variables

Create a `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# HomeExchange Credentials
HOMEEXCHANGE_EMAIL=your-email@example.com
HOMEEXCHANGE_PASSWORD=your-password

# BrowserCloud API Key (optional - will use local browser if not set)
BROWSERCLOUD_API_KEY=your_actual_api_key_here
BROWSERCLOUD_ENDPOINT=wss://chrome-v2.browsercloud.io/?

# Google Sheet ID (from step 4A)
GOOGLE_SHEET_ID=your_sheet_id_here

# Service Account File Path
GOOGLE_SERVICE_ACCOUNT_FILE=./service-account.json

# Google Sheet Tab Name for listings
GOOGLE_SHEET_TAB_NAME=Listings

# Scraper Settings
HEADLESS=true
TAKE_SCREENSHOTS=false
```

**Note:** Search URLs are now managed in the "Searches" tab of your Google Sheet, not in `.env`!

### 6. Setup Google Sheets Structure

Create the "Searches" tab and add your search URLs:

```bash
node setup-sheets.js
```

This will:
1. Create/verify the "Searches" tab
2. Set up the header row
3. Provide instructions for adding URLs

Then manually add your search URLs to the "Searches" tab:

**"Searches" Tab Structure:**
```
Row 1: | URL |  (header)
Row 2: | https://www.homeexchange.com/search-v2/... |
Row 3: | https://www.homeexchange.com/search-v2/... |
...
```

**"Listings" Tab** will be auto-created with:
```
| Timestamp | Location | Title | Link |
```

---

## 🚀 Running the Scraper

### Method 1: Manual Execution (Testing)

**Interactive test menu:**
```bash
./test-cron.sh
```

**Or run directly:**
```bash
# Node.js scraper
node cron.js

# Via PHP wrapper
php run-scraper.php
```

This will:
1. Read search URLs from "Searches" tab in Google Sheet
2. Connect to BrowserCloud (or use local browser if not configured)
3. Log into HomeExchange
4. Scrape all configured searches
5. Add new listings to Google Sheets
6. Exit (no continuous polling)

### Method 2: Cron Job (Recommended for Production)

Set up a cron job to run the scraper on a schedule:

**Every 30 minutes:**
```bash
crontab -e
# Add this line:
*/30 * * * * php /path/to/run-scraper.php >> /path/to/logs/scraper.log 2>&1
```

**Other schedules:**
```bash
# Every hour
0 * * * * php /path/to/run-scraper.php >> /path/to/logs/scraper.log 2>&1

# Twice daily (8 AM and 8 PM)
0 8,20 * * * php /path/to/run-scraper.php >> /path/to/logs/scraper.log 2>&1
```

📖 **See [CRON_SETUP.md](CRON_SETUP.md) for detailed cron job setup**

### Method 3: Web Trigger (On-Demand)

Trigger the scraper via HTTP request:

```bash
# Basic (no auth)
https://yourdomain.com/run-scraper.php

# Secure (with API key)
https://yourdomain.com/trigger-scraper.php?key=YOUR_SECRET_KEY
```

1. Upload project to your web server
2. Edit `trigger-scraper.php` and set a secret key
3. Access the URL to trigger scraping

📖 **See [CRON_SETUP.md](CRON_SETUP.md) for web trigger setup**

---

## 📊 Monitoring & Logs

### View Logs
```bash
# Follow live logs
tail -f logs/scraper.log

# Last 50 lines
tail -n 50 logs/scraper.log

# Find errors
grep -i error logs/scraper.log
```

### Check Cron Status
```bash
# List cron jobs
crontab -l

# View cron execution logs
grep CRON /var/log/syslog
```

---

## 📚 Documentation

- **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - Quick command reference
- **[CRON_SETUP.md](CRON_SETUP.md)** - Detailed cron job setup guide
- **[CRON_IMPLEMENTATION.md](CRON_IMPLEMENTATION.md)** - Technical implementation details
- **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - Common issues and solutions

---

## 🔧 Legacy Mode (Continuous Polling)

If you prefer the old continuous polling mode instead of cron:

```bash
node index.js
```

This runs continuously with polling interval. See the old README sections below for deployment options.

---

## Deployment Options (Legacy)

### Option 1: Run on Your Local Machine
```bash
node index.js
```
Keep the terminal open. Use `screen` or `tmux` to run in background:
```bash
# Using screen
screen -S scraper
node index.js
# Press Ctrl+A then D to detach
# Reattach with: screen -r scraper
```

### Option 2: Run on a Server (VPS/Cloud)
1. Deploy to any Linux server (DigitalOcean, AWS EC2, etc.)
2. Install Node.js
3. Clone project and install dependencies
4. Use PM2 for process management:
```bash
npm install -g pm2
pm2 start index.js --name homeexchange-scraper
pm2 save
pm2 startup
```bash
#!/bin/bash
cd "path/to/your/projects/folder"
/usr/local/bin/node index.js
```

2. Make it executable:
```bash
chmod +x run.sh
```

3. Add to crontab:
```bash
crontab -e
```

Add this line (runs every hour):
```
0 * * * * /path/to/run.sh >> /path/to/scraper.log 2>&1
```

---

## Configuration

### Changing Polling Interval

Edit `.env`:
```env
# Run every 30 minutes
POLLING_INTERVAL_MINUTES=30

# Run every 2 hours
POLLING_INTERVAL_MINUTES=120
```

### Adding More Search URLs

1. Go to HomeExchange.com
2. Perform your search (location, dates, filters)
3. Copy the full URL from the browser
4. Add to `.env` file, separated by commas

Example:
```env
SEARCH_URLS=https://www.homeexchange.com/search-v2/London...,https://www.homeexchange.com/search-v2/Paris...
```

---

## Google Sheets Output

Your sheet will have these columns:

| Timestamp | Location | Title | Link |
|-----------|----------|-------|------|
| 2025-11-09T10:30:00.000Z | Kensington, London | Beautiful 2BR Flat | https://... |
| 2025-11-09T10:30:00.000Z | Chelsea, London | Modern Apartment | https://... |

- **Timestamp**: When the listing was discovered (ISO 8601 format)
- **Location**: Property location from listing
- **Title**: Property title/headline
- **Link**: Direct link to the listing

### First Run Behavior
On the first run, the script will download ALL current listings from your searches. Subsequent runs will only add NEW listings that weren't there before.

---

## Troubleshooting

### "Missing required environment variable"
- Check that your `.env` file exists and has all required variables
- Make sure there are no extra spaces around `=` signs

### "Service account file not found"
- Ensure `service-account.json` is in the project root
- Check the path in `GOOGLE_SERVICE_ACCOUNT_FILE`

### "Login failed"
- Verify HomeExchange credentials in `.env`
- Check if HomeExchange has added CAPTCHA (may need manual intervention)
- Look at `error-*.png` screenshots for visual debugging

### "Failed to launch browser"
- Verify BrowserCloud API key is correct
- Check BrowserCloud dashboard for connection issues
- Ensure you have active credits/subscription

### No listings found
- Verify search URLs are correct (copy-paste from browser)
- Check that you're logged into HomeExchange when creating search URLs
- The site structure may have changed (selectors need updating)

### Debugging
The script saves error screenshots as `error-{timestamp}.png` in the project folder. Check these if scraping fails.

---

## File Structure

```
.
├── index.js              # Main application orchestrator
├── scraper.js            # Puppeteer browser automation
├── googleSheets.js       # Google Sheets integration
├── config.js             # Configuration loader
├── package.json          # Dependencies
├── .env                  # Your credentials (keep private!)
├── .env.example          # Template for .env
├── service-account.json  # Google service account (keep private!)
└── README.md             # This file
```

---

## Security Notes

⚠️ **Never commit these files to Git:**
- `.env` - Contains passwords and API keys
- `service-account.json` - Contains Google credentials
- `*.log` - May contain sensitive data

These are already in `.gitignore`, but be careful when sharing the project.

---

## Maintenance

### Updating Credentials
Edit `.env` file and restart the scraper.

### Monitoring
Check your Google Sheet regularly to ensure new listings are being added.

### BrowserCloud Credits
Monitor your BrowserCloud usage dashboard. Each scrape session uses compute time.

---

## Cost Estimates

**BrowserCloud:**
- Pay-as-you-go: ~$0.01-0.05 per scrape session
- Hourly scraping: ~$30-50/month
- Consider their monthly plans for better rates

**Google Sheets API:**
- Free tier: 300 requests/minute (more than enough)
- No cost for typical usage

---

## Support & Walkthrough

As part of the deliverable, I'm available for:
- ✅ One live call/screen share to walk through setup
- ✅ Helping troubleshoot any deployment issues
- ✅ Answering questions about customization

Feel free to reach out once you're ready to test!

---

## Technical Details

**Built with:**
- Node.js ES Modules
- Puppeteer Core (headless browser)
- Google Sheets API v4
- BrowserCloud managed infrastructure

**Features:**
- Automatic deduplication by URL
- Error handling with retries
- Session management
- Screenshot debugging
- Clean, commented code
- Production-ready error handling

---

## License

Private project - All rights reserved.

---

**Questions?** Contact me for assistance or to schedule the walkthrough call.
