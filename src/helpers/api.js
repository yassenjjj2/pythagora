const args = require('../utils/getArgs.js');
const {PYTHAGORA_API_SERVER} = require("@pythagora.io/js-code-processing").common;

function getApiConfig() {
    // Determine API configuration based on available keys
    // Priority: OpenRouter > OpenAI > Pythagora
    if (args.openrouter_api_key) {
        return {
            apiUrl: 'https://openrouter.ai/api/v1',
            apiKey: args.openrouter_api_key,
            apiKeyType: 'openrouter'
        }
    } else if (args.openai_api_key) {
        return {
            apiUrl: args.pythagora_api_server || PYTHAGORA_API_SERVER,
            apiKey: args.openai_api_key,
            apiKeyType: 'openai'
        }
    } else {
        return {
            apiUrl: args.pythagora_api_server || PYTHAGORA_API_SERVER,
            apiKey: args.pythagora_api_key,
            apiKeyType: 'pythagora'
        }
    }
}

module.exports = {getApiConfig};
