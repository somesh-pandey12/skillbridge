const axios = require('axios');
module.exports = axios.create({
  baseURL: process.env.AI_SERVICE_URL,
  headers: { 'X-Service-Key': process.env.AI_SERVICE_KEY },
  maxRedirects: 0,
  timeout: 120000,
});
