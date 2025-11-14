/**
 * Setup Google Sheets - Create "Searches" tab with headers
 * Run this once to set up your Google Sheet structure
 */

import GoogleSheetsManager from './googleSheets.js';
import config from './config.js';

async function setupSheets() {
  console.log('Setting up Google Sheets structure...\n');

  try {
    const sheetsManager = new GoogleSheetsManager();
    await sheetsManager.initialize();

    const sheetId = config.googleSheets.sheetId;

    // Create/ensure "Searches" tab with header
    console.log('Setting up "Searches" tab...');
    try {
      await sheetsManager.sheets.spreadsheets.values.update({
        spreadsheetId: sheetId,
        range: 'Searches!A1',
        valueInputOption: 'RAW',
        resource: {
          values: [['URL']]
        }
      });
      console.log('✓ "Searches" tab header created');
      console.log('  Please add your search URLs in column A (starting from row 2)\n');
    } catch (error) {
      if (error.message.includes('Unable to parse range')) {
        console.log('✗ "Searches" tab does not exist');
        console.log('  Please create a tab named "Searches" in your Google Sheet first\n');
      } else {
        throw error;
      }
    }

    // Ensure "Listings" tab exists (this is already done by ensureHeaders)
    console.log('✓ "Listings" tab is ready\n');

    console.log('Setup complete!');
    console.log('\nNext steps:');
    console.log('1. Open your Google Sheet');
    console.log('2. Make sure you have a tab named "Searches"');
    console.log('3. Add search URLs in column A (row 1 is header, URLs start from row 2)');
    console.log('4. Test the scraper: node cron.js');
    console.log('5. Set up cron job: see CRON_SETUP.md\n');

  } catch (error) {
    console.error('Setup failed:', error.message);
    process.exit(1);
  }
}

setupSheets();
