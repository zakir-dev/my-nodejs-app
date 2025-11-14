#!/bin/bash

# HomeExchange Scraper - Quick Test Script
# This script helps you test the cron-based scraper setup

echo "======================================================"
echo "HomeExchange Scraper - Cron Test"
echo "======================================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed"
    echo "   Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✓ Node.js found: $(node --version)"

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found"
    echo "   Please create a .env file with your configuration"
    exit 1
fi

echo "✓ .env file found"

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "⚠️  node_modules not found, installing dependencies..."
    npm install
fi

echo "✓ Dependencies installed"
echo ""

# Ask user what to test
echo "What would you like to test?"
echo "  1) Test Node.js scraper directly (node cron.js)"
echo "  2) Test PHP wrapper (php run-scraper.php)"
echo "  3) Setup Google Sheets structure (node setup-sheets.js)"
echo "  4) Exit"
echo ""
read -p "Enter your choice (1-4): " choice

case $choice in
    1)
        echo ""
        echo "======================================================"
        echo "Running Node.js scraper..."
        echo "======================================================"
        echo ""
        node cron.js
        ;;
    2)
        echo ""
        if ! command -v php &> /dev/null; then
            echo "❌ Error: PHP is not installed"
            echo "   Please install PHP to test the PHP wrapper"
            exit 1
        fi
        echo "✓ PHP found: $(php --version | head -n 1)"
        echo ""
        echo "======================================================"
        echo "Running PHP wrapper..."
        echo "======================================================"
        echo ""
        php run-scraper.php
        ;;
    3)
        echo ""
        echo "======================================================"
        echo "Setting up Google Sheets structure..."
        echo "======================================================"
        echo ""
        node setup-sheets.js
        ;;
    4)
        echo "Exiting..."
        exit 0
        ;;
    *)
        echo "Invalid choice. Exiting..."
        exit 1
        ;;
esac

echo ""
echo "======================================================"
echo "Test complete!"
echo "======================================================"
echo ""
echo "If successful, you can now set up a cron job:"
echo "  crontab -e"
echo ""
echo "Add this line to run every 30 minutes:"
echo "  */30 * * * * php $(pwd)/run-scraper.php >> $(pwd)/logs/scraper.log 2>&1"
echo ""
echo "For more details, see CRON_SETUP.md"
echo ""
