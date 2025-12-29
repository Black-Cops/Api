/**
 * Model Configuration
 * 
 * Defines available AI models and their configurations.
 * Models are routed through the antigravity-claude-proxy.
 * 
 * Environment Variables:
 * - DEFAULT_MODEL: Override the default model
 * - PROXY_URL: Base URL for the antigravity-claude-proxy (default: http://localhost:8080)
 */

require('dotenv').config();

// Proxy URL - where antigravity-claude-proxy is running
const PROXY_URL = process.env.PROXY_URL || 'http://localhost:8080';

// Available models configuration
const MODELS = {
  'claude-3-5-sonnet': {
    name: 'claude-3-5-sonnet',
    provider: 'anthropic',
    endpoint: `${PROXY_URL}/v1/messages`,
    maxTokens: 8192,
    description: 'Claude 3.5 Sonnet - Balanced performance and speed'
  },
  'claude-3-opus': {
    name: 'claude-3-opus',
    provider: 'anthropic',
    endpoint: `${PROXY_URL}/v1/messages`,
    maxTokens: 8192,
    description: 'Claude 3 Opus - Most capable model'
  },
  'claude-3-haiku': {
    name: 'claude-3-haiku',
    provider: 'anthropic',
    endpoint: `${PROXY_URL}/v1/messages`,
    maxTokens: 4096,
    description: 'Claude 3 Haiku - Fastest model'
  },
  'gemini-pro': {
    name: 'gemini-pro',
    provider: 'google',
    endpoint: `${PROXY_URL}/v1/gemini/generate`,
    maxTokens: 8192,
    description: 'Google Gemini Pro - Alternative model option'
  },
  'gpt-4o': {
    name: 'gpt-4o',
    provider: 'openai',
    endpoint: `${PROXY_URL}/v1/chat/completions`,
    maxTokens: 8192,
    description: 'GPT-4o - OpenAI model via proxy'
  }
};

// Get default model from environment or use first available
const getDefaultModel = () => {
  if (process.env.DEFAULT_MODEL && MODELS[process.env.DEFAULT_MODEL]) {
    return process.env.DEFAULT_MODEL;
  }
  return 'claude-3-5-sonnet'; // Default fallback
};

// Get model configuration by name
const getModelConfig = (modelName) => {
  const modelKey = modelName || getDefaultModel();
  if (!MODELS[modelKey]) {
    return null;
  }
  return MODELS[modelKey];
};

// List all available models
const listModels = () => {
  return Object.entries(MODELS).map(([key, config]) => ({
    id: key,
    name: config.name,
    provider: config.provider,
    description: config.description
  }));
};

module.exports = {
  MODELS,
  PROXY_URL,
  getDefaultModel,
  getModelConfig,
  listModels
};
