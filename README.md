# AI API Antigravity Proxy Service

A lightweight Node.js/Express API service that routes requests through the open-source [antigravity-claude-proxy](https://github.com/badri-s2001/antigravity-claude-proxy) for free AI model access.

## Features

- 🚀 **Clean REST API** - Simple endpoint for AI chat interactions
- 🔐 **API Key Authentication** - Secure access control via environment variable
- 🔄 **Model Switching** - Support for multiple AI models (Claude, Gemini, GPT)
- 🛡️ **Error Handling** - Proper HTTP status codes and meaningful error messages
- 📝 **Well Documented** - Setup instructions and API examples included

## Prerequisites

1. **Node.js** (v18 or higher recommended)
2. **antigravity-claude-proxy** - Must be set up and running separately
   - [GitHub Repository](https://github.com/badri-s2001/antigravity-claude-proxy)
   - Follow their setup instructions for authentication

## Quick Start

### 1. Clone and Install

```bash
# Navigate to the project directory
cd /path/to/ai-api-antigravity-proxy

# Install dependencies
npm install
```

### 2. Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your settings
nano .env
```

Required settings in `.env`:
- `API_KEY` - Your secure API key (change from default!)
- `PROXY_URL` - URL where antigravity-claude-proxy is running

### 3. Start the Server

```bash
# Start the server
npm start

# Or for development with auto-restart
npm run dev
```

Server will start on `http://localhost:3000` (or your custom PORT).

### 4. Verify Installation

```bash
# Health check
curl http://localhost:3000/api/health

# List available models
curl http://localhost:3000/api/models
```

## API Endpoints

### POST /api/chat

Send a chat message to an AI model.

**Request:**
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "prompt": "Hello! How are you today?",
    "model": "claude-3-5-sonnet"
  }'
```

**Request Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `prompt` | string | Yes | Your message to the AI (max 10,000 chars) |
| `model` | string | No | Model to use (defaults to configured default) |

**Response (Success):**
```json
{
  "message": "Hello! I'm doing great, thank you for asking...",
  "model": "claude-3-5-sonnet",
  "status": "success"
}
```

**Response (Error):**
```json
{
  "status": "error",
  "error": {
    "code": "INVALID_API_KEY",
    "message": "Invalid API key provided"
  }
}
```

### GET /api/models

List available AI models.

```bash
curl http://localhost:3000/api/models \
  -H "Authorization: Bearer YOUR_API_KEY"
```

**Response:**
```json
{
  "models": [
    {
      "id": "claude-3-5-sonnet",
      "name": "claude-3-5-sonnet",
      "provider": "anthropic",
      "description": "Claude 3.5 Sonnet - Balanced performance and speed"
    },
    {
      "id": "claude-3-opus",
      "name": "claude-3-opus",
      "provider": "anthropic",
      "description": "Claude 3 Opus - Most capable model"
    }
  ],
  "default": "claude-3-5-sonnet",
  "status": "success"
}
```

### GET /api/health

Health check endpoint (no authentication required).

```bash
curl http://localhost:3000/api/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Authentication

All API endpoints (except `/api/health`) require authentication via the `Authorization` header:

```bash
-H "Authorization: Bearer YOUR_API_KEY"
```

### Setting Up API Key

1. Generate a secure API key:
   ```bash
   # Linux/macOS
   openssl rand -hex 32
   
   # Or use Node.js
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. Add to your `.env` file:
   ```env
   API_KEY=your-generated-api-key
   ```

3. Restart the server

### Development Bypass

For local development, you can bypass authentication:

```env
BYPASS_AUTH=true
```

⚠️ **Warning**: Never use `BYPASS_AUTH=true` in production!

## Available Models

| Model ID | Provider | Description |
|----------|----------|-------------|
| `claude-3-5-sonnet` | Anthropic | Balanced performance and speed |
| `claude-3-opus` | Anthropic | Most capable model |
| `claude-3-haiku` | Anthropic | Fastest model |
| `gemini-pro` | Google | Alternative model option |
| `gpt-4o` | OpenAI | OpenAI model via proxy |

To add more models, edit `src/config/models.js`.

## Project Structure

```
ai-api-antigravity-proxy/
├── .env.example          # Environment template
├── .gitignore            # Git ignore rules
├── package.json          # NPM dependencies
├── README.md             # This file
└── src/
    ├── config/
    │   └── models.js     # Model configuration
    ├── middleware/
    │   └── auth.js       # API key authentication
    ├── routes/
    │   └── chat.js       # API routes
    └── server.js         # Express server entry point
```

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Missing Authorization header |
| `INVALID_AUTH_FORMAT` | 401 | Invalid header format |
| `INVALID_API_KEY` | 401 | Incorrect API key |
| `INVALID_REQUEST` | 400 | Bad request format |
| `PROXY_UNAVAILABLE` | 503 | Cannot connect to proxy |
| `PROXY_TIMEOUT` | 504 | Request to AI model timed out |
| `PROXY_AUTH_ERROR` | 502 | Proxy authentication failed |
| `RATE_LIMITED` | 503 | Rate limited by AI provider |
| `PROXY_ERROR` | 502 | Proxy returned an error |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

## Troubleshooting

### "ECONNREFUSED" Error
The antigravity-claude-proxy is not running. Start it first:
```bash
# Check proxy is running
curl http://localhost:8080/health
```

### Authentication Failures
1. Verify your API key in `.env`
2. Ensure you're using the correct `Authorization: Bearer` header
3. Check for typos in the API key

### Slow Responses
- Try shorter prompts
- Check if the proxy or upstream AI service is experiencing high load

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# View logs
tail -f server.log
```

## Security Notes

- 🔑 Always use a strong, unique API key in production
- 🚫 Never commit `.env` files to version control
- 🔒 Use HTTPS in production
- 📊 Monitor API usage and logs

## License

MIT

## Credits

- [antigravity-claude-proxy](https://github.com/badri-s2001/antigravity-claude-proxy) for the proxy infrastructure
- Anthropic, Google, and OpenAI for their AI models
