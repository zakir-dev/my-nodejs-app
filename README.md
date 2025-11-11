# HomeExchange.com Scraper

A production-ready headless browser scraper that monitors HomeExchange.com for new listings, authenticates securely, and stores results in Google Sheets. Designed to run on BrowserCloud with 30 minutes polling.

## Features

✅ **Automated Authentication** - Logs into HomeExchange.com and maintains session  
✅ **Multiple Search Support** - Configure unlimited search URLs  
✅ **Smart Deduplication** - Only adds new listings to Google Sheets  
✅ **BrowserCloud Integration** - Runs on managed cloud browser infrastructure  
✅ **30 Minutes Polling** - Configurable interval (default: 30 minutes)  
✅ **Error Recovery** - Automatic retries and screenshot debugging  
✅ **Clean Code** - Well-commented and maintainable

## Prerequisites

1. **Node.js** - [Download here](https://nodejs.org/en/download)
2. **BrowserCloud Account** - [Sign up here](https://www.browsercloud.io/)
3. **Google Cloud Service Account** - For Google Sheets API access
4. **HomeExchange Account** - Active subscription required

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

Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# HomeExchange Credentials
HOMEEXCHANGE_EMAIL=ronan.gouello@gmail.com
HOMEEXCHANGE_PASSWORD=fonju3-duWgyc-hornet

# BrowserCloud API Key (from step 3)
BROWSERCLOUD_API_KEY=your_actual_api_key_here

# Google Sheet ID (from step 4A)
GOOGLE_SHEET_ID=your_sheet_id_here

# Service Account File Path
GOOGLE_SERVICE_ACCOUNT_FILE=./service-account.json

# Polling interval in minutes (30 = half-an-hour)
POLLING_INTERVAL_MINUTES=30

# Search URLs (comma-separated, add as many as you want)
SEARCH_URLS=https://www.homeexchange.com/search-v2/Kensington%20and%20Chelsea%2C%20England%2C%20United%20Kingdom?bounds=51.47748584851544%2C-0.19881729917190682%2C51.51409284962759%2C-0.15213188922243148&is_private_room=false&bedrooms=2&place_id=false&adults=4&exchange_types=available%2Cguest-wanted&date_ranges=2025-12-19_2025-12-24

# Optional: Headless mode (true/false)
HEADLESS=true

TAKE_SCREENSHOTS=false
```

#### Adding Multiple Search URLs:
Separate URLs with commas (no line breaks):

```env
SEARCH_URLS=https://www.homeexchange.com/search-v2/London...,https://www.homeexchange.com/search-v2/Paris...,https://www.homeexchange.com/search-v2/Tokyo...
```

---

## Running the Scraper

### Test Run (Single Scrape):
```bash
npm start
```

This will:
1. Connect to BrowserCloud (if successful otherwise run locally)
2. Log into HomeExchange
3. Scrape all configured searches
4. Add new listings to Google Sheets
5. Exit after one cycle

### Production Run (Continuous):
The scraper automatically runs in continuous mode by default. Just run:

```bash
npm start
```

It will scrape every 30 minutes (or your configured interval) until you stop it with `Ctrl+C`.

---

## Deployment Options

### Option 1: Run on Your Local Machine
```bash
npm start
```
Keep the terminal open. Use `screen` or `tmux` to run in background:
```bash
# Using screen
screen -S scraper
npm start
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
```

### Option 3: Use Cron (Scheduled Tasks)
Instead of continuous running, use cron to run every 30 minutes:

1. Create a wrapper script `run.sh`:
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
