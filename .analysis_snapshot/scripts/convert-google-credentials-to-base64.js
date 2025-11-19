#!/usr/bin/env node

/**
 * Convert Google Service Account JSON to Base64 for Convex/Edge environments
 * Usage: node scripts/convert-google-credentials-to-base64.js path/to/service-account.json
 */

import fs from 'fs';
import path from 'path';

function convertToBase64() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('❌ Please provide the path to your service account JSON file');
    console.error('Usage: node scripts/convert-google-credentials-to-base64.js path/to/service-account.json');
    process.exit(1);
  }

  const filePath = args[0];
  
  if (!fs.existsSync(filePath)) {
    console.error(`❌ File not found: ${filePath}`);
    process.exit(1);
  }

  try {
    const jsonContent = fs.readFileSync(filePath, 'utf8');
    
    const credentials = JSON.parse(jsonContent);
    
    if (!credentials.type || credentials.type !== 'service_account') {
      console.warn('⚠️  Warning: This doesn\'t appear to be a service account JSON file');
      console.warn('Expected "type": "service_account" but found:', credentials.type);
    }
    
    const base64String = Buffer.from(jsonContent).toString('base64');
    
    console.log('✅ Successfully converted service account to base64!');
    console.log('\n📋 Copy this base64 string to your .env.local file:');
    console.log('\n' + '='.repeat(60));
    console.log(base64String);
    console.log('='.repeat(60) + '\n');
    
    console.log('📝 Or add this line to your .env.local file:');
    console.log('GOOGLE_APPLICATION_CREDENTIALS_BASE64=' + base64String);
    
    const outputPath = path.join(process.cwd(), 'google-credentials-base64.txt');
    fs.writeFileSync(outputPath, base64String);
    console.log(`\n💾 Base64 string also saved to: ${outputPath}`);
    
  } catch (error) {
    console.error('❌ Error processing file:', error.message);
    process.exit(1);
  }
}

convertToBase64();
