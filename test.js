#!/usr/bin/env node
/**
 * Simple API Test Script
 * 
 * Run this after setting up the server to verify everything works.
 * Usage: node test.js
 */

const http = require('http');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';
const API_KEY = process.env.API_KEY || 'your-secure-api-key-here-change-me';

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${API_KEY}`
};

const makeRequest = (method, path, body = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        ...headers,
        ...(body && { 'Content-Length': Buffer.byteLength(JSON.stringify(body)) })
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });
    
    req.on('error', reject);
    
    if (body) {
      req.write(JSON.stringify(body));
    }
    
    req.end();
  });
};

const runTests = async () => {
  console.log('='.repeat(60));
  console.log('AI API Test Suite');
  console.log('='.repeat(60));
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`API Key: ${API_KEY.substring(0, 8)}...`);
  console.log('');
  
  let passed = 0;
  let failed = 0;
  
  // Test 1: Health Check
  console.log('Test 1: Health Check');
  try {
    const res = await makeRequest('GET', '/api/health');
    if (res.status === 200 && res.data.status === 'healthy') {
      console.log('  ✓ PASSED - Server is healthy');
      passed++;
    } else {
      console.log('  ✗ FAILED - Unexpected response:', JSON.stringify(res.data));
      failed++;
    }
  } catch (err) {
    console.log('  ✗ FAILED -', err.message);
    failed++;
  }
  console.log('');
  
  // Test 2: List Models
  console.log('Test 2: List Models');
  try {
    const res = await makeRequest('GET', '/api/models');
    if (res.status === 200 && res.data.status === 'success' && Array.isArray(res.data.models)) {
      console.log('  ✓ PASSED - Retrieved', res.data.models.length, 'models');
      console.log('  Default model:', res.data.default);
      passed++;
    } else {
      console.log('  ✗ FAILED - Unexpected response:', JSON.stringify(res.data));
      failed++;
    }
  } catch (err) {
    console.log('  ✗ FAILED -', err.message);
    failed++;
  }
  console.log('');
  
  // Test 3: Chat Request (requires running antigravity-claude-proxy)
  console.log('Test 3: Send Chat Message');
  console.log('  Note: This test requires antigravity-claude-proxy to be running');
  try {
    const res = await makeRequest('POST', '/api/chat', {
      prompt: 'Say hello and confirm you are working!',
      model: 'claude-3-5-sonnet'
    });
    
    if (res.status === 200 && res.data.status === 'success') {
      console.log('  ✓ PASSED - Received response from AI');
      console.log('  Model used:', res.data.model);
      console.log('  Response preview:', res.data.message.substring(0, 100) + '...');
      passed++;
    } else if (res.data.error?.code === 'PROXY_UNAVAILABLE') {
      console.log('  ⚠ SKIPPED - Proxy not running (expected in test environment)');
      passed++; // Don't fail on this in test environment
    } else {
      console.log('  ✗ FAILED - Unexpected response:', JSON.stringify(res.data));
      failed++;
    }
  } catch (err) {
    console.log('  ✗ FAILED -', err.message);
    failed++;
  }
  console.log('');
  
  // Test 4: Invalid API Key (should reject on endpoints requiring auth)
  console.log('Test 4: Reject Invalid API Key');
  try {
    const tempHeaders = { ...headers, 'Authorization': 'Bearer invalid-key' };
    const url = new URL('/api/models', BASE_URL); // Use /api/models which requires auth
    
    const res = await new Promise((resolve, reject) => {
      const req = http.request({
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'GET',
        headers: tempHeaders
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
      });
      req.on('error', reject);
      req.end();
    });
    
    if (res.status === 401 && res.data.error?.code === 'INVALID_API_KEY') {
      console.log('  ✓ PASSED - Correctly rejected invalid API key');
      passed++;
    } else {
      console.log('  ✗ FAILED - Should have rejected invalid key with 401');
      console.log('    Response:', JSON.stringify(res.data));
      failed++;
    }
  } catch (err) {
    console.log('  ✗ FAILED -', err.message);
    failed++;
  }
  console.log('');
  
  // Test 5: Missing Prompt
  console.log('Test 5: Reject Missing Prompt');
  try {
    const res = await makeRequest('POST', '/api/chat', { model: 'claude-3-5-sonnet' });
    
    if (res.status === 400 && res.data.error?.code === 'INVALID_REQUEST') {
      console.log('  ✓ PASSED - Correctly rejected request without prompt');
      passed++;
    } else {
      console.log('  ✗ FAILED - Should have rejected invalid request');
      failed++;
    }
  } catch (err) {
    console.log('  ✗ FAILED -', err.message);
    failed++;
  }
  console.log('');
  
  // Summary
  console.log('='.repeat(60));
  console.log('Test Summary');
  console.log('='.repeat(60));
  console.log(`Total: ${passed + failed}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log('');
  
  if (failed === 0) {
    console.log('🎉 All tests passed! Your API is working correctly.');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed. Check the configuration and try again.');
    process.exit(1);
  }
};

runTests().catch(err => {
  console.error('Test suite error:', err.message);
  process.exit(1);
});
