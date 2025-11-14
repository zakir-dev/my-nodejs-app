/**
 * Google Sheets Integration Module
 * Handles reading and writing listing data to Google Sheets
 */

import { google } from 'googleapis';
import fs from 'fs';
import config from './config.js';

class GoogleSheetsManager {
  constructor() {
    this.sheets = null;
    this.auth = null;
  }

  /**
   * Initialize Google Sheets API with service account
   */
  async initialize() {
    try {
      // Load service account credentials
      const serviceAccountPath = config.googleSheets.serviceAccountFile;
      
      if (!fs.existsSync(serviceAccountPath)) {
        throw new Error(`Service account file not found: ${serviceAccountPath}`);
      }

      const credentials = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

      // Create JWT auth client
      this.auth = new google.auth.JWT(
        credentials.client_email,
        null,
        credentials.private_key,
        ['https://www.googleapis.com/auth/spreadsheets']
      );

      await this.auth.authorize();
      
      this.sheets = google.sheets({ version: 'v4', auth: this.auth });
      
      console.log('Google Sheets API initialized');
      
      // Ensure the sheet has proper headers
      await this.ensureHeaders();
      
      return true;
    } catch (error) {
      console.error('Failed to initialize Google Sheets:', error.message);
      throw error;
    }
  }

  /**
   * Ensure the sheet has the correct headers
   */
  async ensureHeaders() {
    try {
      const sheetId = config.googleSheets.sheetId;
      const sheetName = config.googleSheets.sheetName;

      // Check if headers exist
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: sheetId,
        range: `${sheetName}!A1:D1`
      });

      const headers = response.data.values?.[0] || [];
      const expectedHeaders = ['Timestamp', 'Location', 'Title', 'Link'];

      // If headers don't match, set them
      if (JSON.stringify(headers) !== JSON.stringify(expectedHeaders)) {
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: sheetId,
          range: `${sheetName}!A1:D1`,
          valueInputOption: 'RAW',
          resource: {
            values: [expectedHeaders]
          }
        });
        console.log('Sheet headers initialized');
      }
    } catch (error) {
      console.error('Error ensuring headers:', error.message);
      throw error;
    }
  }

  /**
   * Get search URLs from the "Searches" tab in Google Sheets
   * @returns {Array<string>} Array of search URLs
   */
  async getSearchUrls() {
    try {
      const sheetId = config.googleSheets.sheetId;
      const searchesTabName = 'Searches';

      console.log('Reading search URLs from "Searches" sheet tab...');

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: sheetId,
        range: `${searchesTabName}!A:A` // First column contains URLs
      });

      const values = response.data.values || [];
      
      // Skip header row and collect all valid URLs
      const searchUrls = values
        .slice(1) // Skip header
        .map(row => row[0])
        .filter(url => url && url.trim() && url.startsWith('http'))
        .map(url => url.trim());

      console.log(`Found ${searchUrls.length} search URLs in "Searches" tab`);
      
      if (searchUrls.length > 0) {
        searchUrls.forEach((url, index) => {
          console.log(`   ${index + 1}. ${url.substring(0, 80)}${url.length > 80 ? '...' : ''}`);
        });
      }

      return searchUrls;
    } catch (error) {
      console.error('Error getting search URLs from sheet:', error.message);
      console.error('Make sure you have a "Searches" tab in your Google Sheet');
      console.error('The first column should contain search URLs (with header in row 1)');
      return []; // Return empty array on error
    }
  }

  /**
   * Get all existing listings from the sheet to avoid duplicates
   * @returns {Set<string>} Set of listing URLs
   */
  async getExistingListings() {
    try {
      const sheetId = config.googleSheets.sheetId;
      const sheetName = config.googleSheets.sheetName;

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: sheetId,
        range: `${sheetName}!D:D` // Link column
      });

      const values = response.data.values || [];
      
      // Skip header row and collect all URLs
      const existingUrls = new Set(
        values.slice(1)
          .map(row => row[0])
          .filter(url => url && url.trim())
      );

      console.log(`Found ${existingUrls.size} existing listings in sheet`);
      
      return existingUrls;
    } catch (error) {
      console.error('Error getting existing listings:', error.message);
      return new Set(); // Return empty set on error
    }
  }

  /**
   * Append new listings to the sheet
   * @param {Array} listings - Array of listing objects
   * @returns {number} Number of listings added
   */
  async appendListings(listings) {
    if (!listings || listings.length === 0) {
      return 0;
    }

    try {
      const sheetId = config.googleSheets.sheetId;
      const sheetName = config.googleSheets.sheetName;

      // Format listings as rows
      const rows = listings.map(listing => [
        listing.timestamp,
        listing.location,
        listing.title,
        listing.link
      ]);

      await this.sheets.spreadsheets.values.append({
        spreadsheetId: sheetId,
        range: `${sheetName}!A:D`,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        resource: {
          values: rows
        }
      });

      console.log(`Added ${listings.length} new listings to Google Sheets`);
      
      return listings.length;
    } catch (error) {
      console.error('Error appending listings:', error.message);
      throw error;
    }
  }

  /**
   * Batch update to add multiple listings efficiently
   * @param {Array} newListings - Array of new listing objects
   */
  async addNewListings(newListings) {
    if (!newListings || newListings.length === 0) {
      console.log('No new listings to add');
      return 0;
    }

    // Get existing listings to avoid duplicates
    const existingUrls = await this.getExistingListings();

    // Filter out duplicates
    const uniqueListings = newListings.filter(
      listing => !existingUrls.has(listing.link)
    );

    if (uniqueListings.length === 0) {
      console.log('All listings already exist in sheet (no duplicates to add)');
      return 0;
    }

    console.log(`Adding ${uniqueListings.length} new unique listings...`);

    return await this.appendListings(uniqueListings);
  }
}

export default GoogleSheetsManager;
