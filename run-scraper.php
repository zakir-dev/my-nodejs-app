<?php

/**
 * HomeExchange Scraper - PHP Cron Job Runner
 * 
 * This file should be called by a cron job to run the scraper.
 * It executes the Node.js scraper and returns the output.
 * 
 * Example cron job (runs every 30 minutes):
 * *30 * * * * php /path/to/run-scraper.php >> /path/to/logs/scraper.log 2>&1
 * 
 * Or call it via web:
 * https://yourdomain.com/run-scraper.php
 */

// Set execution time limit (10 minutes)
set_time_limit(600);

// Get the directory where this PHP file is located
$scriptDir = __DIR__;

// Change to the script directory
chdir($scriptDir);

// Log start time
$startTime = date('Y-m-d H:i:s');
echo "==========================================================\n";
echo "Scraper started at: $startTime\n";
echo "==========================================================\n\n";

// Check if Node.js is available
$nodeCheck = shell_exec('which node 2>&1');
if (empty($nodeCheck)) {
    echo "ERROR: Node.js not found. Please install Node.js.\n";
    exit(1);
}

$nodePath = trim($nodeCheck);
echo "Using Node.js: $nodePath\n\n";

// Build the command to run the Node.js scraper
$command = "cd " . escapeshellarg($scriptDir) . " && node cron.js 2>&1";

// Execute the scraper
echo "Executing scraper...\n";
echo "Command: $command\n\n";

// Run the command and capture output
$output = [];
$returnCode = 0;
exec($command, $output, $returnCode);

// Print the output
echo implode("\n", $output) . "\n";

// Log completion
$endTime = date('Y-m-d H:i:s');
echo "\n==========================================================\n";
echo "Scraper finished at: $endTime\n";
echo "Exit code: $returnCode\n";
echo "==========================================================\n";

// Return appropriate HTTP status code if called via web
if (php_sapi_name() !== 'cli') {
    if ($returnCode === 0) {
        http_response_code(200);
        echo "\nStatus: SUCCESS\n";
    } else {
        http_response_code(500);
        echo "\nStatus: FAILED\n";
    }
}

exit($returnCode);
