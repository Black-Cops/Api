/**
 * Chat Routes
 * 
 * API endpoints for AI chat interactions.
 * Routes requests through antigravity-claude-proxy to access free AI models.
 */

const express = require('express');
const axios = require('axios');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { getModelConfig, getDefaultModel } = require('../config/models');

const router = express.Router();

// Request timeout for proxy requests (30 seconds)
const REQUEST_TIMEOUT = 30000;

/**
 * Validate chat request body
 * @param {Object} body - Request body
 * @returns {Object} Validation result with isValid and error message
 */
const validateChatRequest = (body) => {
  if (!body) {
    return { isValid: false, error: 'Request body is required' };
  }
  
  if (!body.prompt || typeof body.prompt !== 'string') {
    return { isValid: false, error: 'Prompt is required and must be a string' };
  }
  
  if (body.prompt.trim().length === 0) {
    return { isValid: false, error: 'Prompt cannot be empty' };
  }
  
  if (body.prompt.length > 10000) {
    return { isValid: false, error: 'Prompt exceeds maximum length of 10,000 characters' };
  }
  
  // Validate model if provided
  if (body.model) {
    const modelConfig = getModelConfig(body.model);
    if (!modelConfig) {
      return { isValid: false, error: `Unknown model: ${body.model}` };
    }
  }
  
  return { isValid: true };
};

/**
 * Format response from Anthropic-style proxy
 * @param {Object} responseData - Raw response from proxy
 * @param {string} modelName - Name of the model used
 * @returns {string} Formatted message
 */
const formatAnthropicResponse = (responseData, modelName) => {
  // Handle different response formats from the proxy
  if (responseData.content && Array.isArray(responseData.content)) {
    // Anthropic format: { content: [{ type: 'text', text: '...' }] }
    return responseData.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('');
  }
  
  // Handle simple text response
  if (responseData.text) {
    return responseData.text;
  }
  
  // Handle OpenAI chat completion format (some proxies may return this)
  if (responseData.choices && Array.isArray(responseData.choices)) {
    return responseData.choices[0]?.message?.content || '';
  }
  
  // Handle direct string response
  if (typeof responseData === 'string') {
    return responseData;
  }
  
  return `Response from ${modelName}`;
};

/**
 * POST /api/chat
 * Main endpoint for AI chat interactions
 * 
 * Request Body:
 * {
 *   "prompt": "Your question or message",
 *   "model": "optional-model-name"  // defaults to configured default
 * }
 * 
 * Response:
 * {
 *   "message": "AI model response",
 *   "model": "model-name-used",
 *   "status": "success"
 * }
 */
router.post('/chat', optionalAuth, async (req, res) => {
  try {
    // Validate request body
    const validation = validateChatRequest(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_REQUEST',
          message: validation.error
        }
      });
    }
    
    const { prompt, model: requestedModel } = req.body;
    
    // Get model configuration
    const modelConfig = getModelConfig(requestedModel);
    const modelName = requestedModel || getDefaultModel();
    
    // Build request to antigravity-claude-proxy
    // Translating to Anthropic-style /v1/messages format
    const proxyRequest = {
      model: modelConfig.name,
      max_tokens: modelConfig.maxTokens,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    };
    
    // Make request to proxy
    let responseData;
    
    try {
      const response = await axios.post(
        modelConfig.endpoint,
        proxyRequest,
        {
          timeout: REQUEST_TIMEOUT,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );
      responseData = response.data;
    } catch (proxyError) {
      // Handle proxy errors with meaningful messages
      if (proxyError.code === 'ECONNREFUSED') {
        return res.status(503).json({
          status: 'error',
          error: {
            code: 'PROXY_UNAVAILABLE',
            message: 'Unable to connect to antigravity-claude-proxy. Please ensure the proxy is running.'
          }
        });
      }
      
      if (proxyError.code === 'ETIMEDOUT' || proxyError.code === 'ECONNABORTED') {
        return res.status(504).json({
          status: 'error',
          error: {
            code: 'PROXY_TIMEOUT',
            message: 'Request to AI model timed out. Please try again with a shorter prompt.'
          }
        });
      }
      
      // Proxy returned an error response
      if (proxyError.response) {
        const status = proxyError.response.status;
        const errorData = proxyError.response.data;
        
        // Handle authentication errors from proxy
        if (status === 401) {
          return res.status(502).json({
            status: 'error',
            error: {
              code: 'PROXY_AUTH_ERROR',
              message: 'Proxy authentication failed. Please check your antigravity-claude-proxy credentials.'
            }
          });
        }
        
        // Handle rate limiting
        if (status === 429) {
          return res.status(503).json({
            status: 'error',
            error: {
              code: 'RATE_LIMITED',
              message: 'Rate limited by AI provider. Please wait before making more requests.'
            }
          });
        }
        
        // Generic proxy error
        return res.status(502).json({
          status: 'error',
          error: {
            code: 'PROXY_ERROR',
            message: errorData?.error?.message || 'Proxy returned an error'
          }
        });
      }
      
      // Rethrow for general error handling
      throw proxyError;
    }
    
    // Format the response
    const message = formatAnthropicResponse(responseData, modelName);
    
    // Return success response
    return res.status(200).json({
      message: message,
      model: modelName,
      status: 'success'
    });
    
  } catch (error) {
    // General error handling
    console.error('Chat endpoint error:', error.message);
    
    return res.status(500).json({
      status: 'error',
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred. Please try again later.'
      }
    });
  }
});

/**
 * GET /api/models
 * List available models
 * 
 * Response:
 * {
 *   "models": [
 *     { "id": "claude-3-5-sonnet", "name": "...", "provider": "...", "description": "..." }
 *   ],
 *   "default": "claude-3-5-sonnet",
 *   "status": "success"
 * }
 */
router.get('/models', optionalAuth, (req, res) => {
  return res.status(200).json({
    models: require('../config/models').listModels(),
    default: getDefaultModel(),
    status: 'success'
  });
});

/**
 * GET /api/health
 * Health check endpoint (no auth required)
 */
router.get('/health', (req, res) => {
  return res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
