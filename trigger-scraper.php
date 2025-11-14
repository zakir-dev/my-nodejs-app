<?php

/**
 * HomeExchange Scraper - Secure Web Trigger
 * 
 * This file provides a secure way to trigger the scraper via web request.
 * It includes authentication to prevent unauthorized access.
 * 
 * Usage:
 * https://yourdomain.com/trigger-scraper.php?key=YOUR_SECRET_KEY
 * 
 * Setup:
 * 1. Change the $SECRET_KEY below to a random string
 * 2. Keep this key private and secure
 * 3. Use it when making requests to trigger the scraper
 */

// SECURITY: Change this to a random, secure string
// Generate one at: https://randomkeygen.com/ or use: openssl rand -hex 32
$SECRET_KEY = 'CHANGE_ME_TO_A_RANDOM_STRING';

// Verify the secret key
if (!isset($_GET['key']) || $_GET['key'] !== $SECRET_KEY) {
    http_response_code(403);
    header('Content-Type: application/json');
    echo json_encode([
        'status' => 'error',
        'message' => 'Unauthorized: Invalid or missing API key'
    ]);
    exit;
}

// Optional: IP whitelist for extra security
// Uncomment and add your IPs if needed
// $ALLOWED_IPS = ['127.0.0.1', '::1', '123.456.789.0'];
// if (!in_array($_SERVER['REMOTE_ADDR'], $ALLOWED_IPS)) {
//     http_response_code(403);
//     header('Content-Type: application/json');
//     echo json_encode([
//         'status' => 'error',
//         'message' => 'Unauthorized: IP address not allowed'
//     ]);
//     exit;
// }

// Set response type
header('Content-Type: text/plain');

// Set execution time limit (10 minutes)
set_time_limit(600);

// Get the directory where this PHP file is located
$scriptDir = __DIR__;

// Change to the script directory
chdir($scriptDir);

// Log start time
$startTime = date('Y-m-d H:i:s');
echo "==========================================================\n";
echo "Scraper triggered via web at: $startTime\n";
echo "IP Address: " . $_SERVER['REMOTE_ADDR'] . "\n";
echo "==========================================================\n\n";

// Check if Node.js is available
$nodeCheck = shell_exec('which node 2>&1');
if (empty($nodeCheck)) {
    echo "ERROR: Node.js not found. Please install Node.js.\n";
    http_response_code(500);
    exit(1);
}

$nodePath = trim($nodeCheck);
echo "Using Node.js: $nodePath\n\n";

// Build the command to run the Node.js scraper
$command = "cd " . escapeshellarg($scriptDir) . " && node cron.js 2>&1";

// Execute the scraper
echo "Executing scraper...\n";
echo "Command: $command\n\n";

// Flush output buffer to show progress in real-time
ob_flush();
flush();

// Run the command and stream output
$descriptorspec = [
    0 => ["pipe", "r"],  // stdin
    1 => ["pipe", "w"],  // stdout
    2 => ["pipe", "w"]   // stderr
];

$process = proc_open($command, $descriptorspec, $pipes);

if (is_resource($process)) {
    // Close stdin
    fclose($pipes[0]);

    // Read and output stdout
    while ($line = fgets($pipes[1])) {
        echo $line;
        ob_flush();
        flush();
    }
    fclose($pipes[1]);

    // Read and output stderr
    while ($line = fgets($pipes[2])) {
        echo $line;
        ob_flush();
        flush();
    }
    fclose($pipes[2]);

    // Get return code
    $returnCode = proc_close($process);
} else {
    echo "ERROR: Failed to start process\n";
    http_response_code(500);
    exit(1);
}

// Log completion
$endTime = date('Y-m-d H:i:s');
echo "\n==========================================================\n";
echo "Scraper finished at: $endTime\n";
echo "Exit code: $returnCode\n";
echo "==========================================================\n";

// Return appropriate HTTP status code
if ($returnCode === 0) {
    http_response_code(200);
    echo "\nStatus: SUCCESS\n";
} else {
    http_response_code(500);
    echo "\nStatus: FAILED\n";
}

exit($returnCode);
