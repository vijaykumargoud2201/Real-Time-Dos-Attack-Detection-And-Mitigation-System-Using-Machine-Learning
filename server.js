const express = require("express");
const http = require("http");
const axios = require("axios");
const WebSocket = require("ws");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let trafficLogs = [];
let isMitigated = false;

const VULNERABLE_SITE = "http://localhost:4000";
const ML_SERVICE_URL = "http://localhost:5001/predict";
const TIMEOUT_MS = 10000; // 10s

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 300 });
const axiosInstance = axios.create({ httpAgent });

function getRandomIp() {
  return (
    (Math.floor(Math.random() * 255) + 1) + '.' +
    Math.floor(Math.random() * 255) + '.' +
    Math.floor(Math.random() * 255) + '.' +
    Math.floor(Math.random() * 255)
  );
}

async function classifyTraffic(logEntry) {
  // Normal web traffic pattern by default
  let rps = 5, unique_ips = 10;

  // Attack traffic ONLY for explicit dos-bot or ML-detected
  if (logEntry.userAgent && logEntry.userAgent.toLowerCase().includes('dos-bot')) {
    rps = 350;
    unique_ips = 3;
  }

  const features = { features: [rps, unique_ips, 500] };

  try {
    const mlResponse = await axiosInstance.post(ML_SERVICE_URL, features, { timeout: 1000 });
    return mlResponse.data?.prediction === 1;
  } catch (error) {
    console.error("[Backend] ML service fallback due to:", error.message);
    // Only treat as attack if user-agent is clearly "dos-bot"
    return !!(logEntry.userAgent && logEntry.userAgent.toLowerCase().includes('dos-bot'));
  }
}

function broadcastUpdate() {
  const data = JSON.stringify({
    mitigationActive: isMitigated,
    isMitigated,
    attackDetected: trafficLogs.some(log => log.isAttack && log.blocked),
    trafficLogs: trafficLogs.slice(-500)
  });
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) client.send(data);
  });
}
setInterval(broadcastUpdate, 250);

app.get("/*", async (req, res) => {
  let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'] || 'N/A';

  const log = {
    ip,
    path: req.path,
    userAgent,
    time: new Date().toISOString(),
    isAttack: false,
    blocked: false,
    status: 200
  };

  // Classification using ML/fallback logic; browser refresh will NOT trigger attack.
  const isMalicious = await classifyTraffic(log);
  if (isMalicious) log.isAttack = true;

  // Assign random IP ONLY for detected attacks
  if (log.isAttack) {
    log.ip = getRandomIp();
    console.log('Attack detected! Random IP assigned:', log.ip);
  }

  // Block only if mitigation is enabled and request is malicious
  if (isMitigated && isMalicious) {
    log.status = 403;
    log.blocked = true;
    trafficLogs.push(log);
    const ONE_HOUR = 60 * 60 * 1000;
    const now = Date.now();
    trafficLogs = trafficLogs.filter(l => new Date(l.time).getTime() > now - ONE_HOUR);
    return res.status(403).send("🚨 Mitigation Filter Active: Request Blocked.");
  }

  // Proxy through for all other cases
  try {
    const targetUrl = `${VULNERABLE_SITE}${req.path}`;
    const response = await axiosInstance.get(targetUrl, {
      headers: { 'User-Agent': userAgent, 'X-Forwarded-For': ip },
      timeout: TIMEOUT_MS
    });
    log.status = response.status;
    trafficLogs.push(log);
    const ONE_HOUR = 60 * 60 * 1000;
    const now = Date.now();
    trafficLogs = trafficLogs.filter(l => new Date(l.time).getTime() > now - ONE_HOUR);
    return res.status(response.status).send(response.data);
  } catch (error) {
    log.status = 503;
    trafficLogs.push(log);
    const ONE_HOUR = 60 * 60 * 1000;
    const now = Date.now();
    trafficLogs = trafficLogs.filter(l => new Date(l.time).getTime() > now - ONE_HOUR);
    console.error("[Backend] Proxy error:", error.message);
    return res.status(503).send("❌ Vulnerable site unavailable (503 Service Unavailable).");
  }
});

app.post("/mitigate/start", (req, res) => {
  isMitigated = true;
  broadcastUpdate();
  res.json({ message: "✅ Manual Mitigation activated." });
});

app.post("/mitigate/stop", (req, res) => {
  isMitigated = false;
  trafficLogs = [];
  broadcastUpdate();
  res.json({ message: "✅ Mitigation and logs reset." });
});

wss.on("connection", (ws) => {
  broadcastUpdate();
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
  console.log(`ML Service target: ${ML_SERVICE_URL}`);
});



// const express = require("express");
// const http = require("http");
// const axios = require("axios");
// const WebSocket = require("ws");
// const cors = require("cors");

// const app = express();
// app.use(cors());
// app.use(express.json());

// const server = http.createServer(app);
// const wss = new WebSocket.Server({ server });

// let trafficLogs = [];
// let isMitigated = false;

// const VULNERABLE_SITE = "http://localhost:4000";
// const ML_SERVICE_URL = "http://localhost:5001/predict";
// const TIMEOUT_MS = 10000; // 10s

// const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 300 });
// const axiosInstance = axios.create({ httpAgent });

// // Utility for generating a random IPv4 address (for attack simulation)
// function getRandomIp() {
//   return (
//     (Math.floor(Math.random() * 255) + 1) + '.' +
//     Math.floor(Math.random() * 255) + '.' +
//     Math.floor(Math.random() * 255) + '.' +
//     Math.floor(Math.random() * 255)
//   );
// }

// // Classify traffic as attack ONLY for obvious DoS bot or based on ML result
// async function classifyTraffic(logEntry) {
//   // Default: normal web traffic pattern
//   let rps = 5, unique_ips = 10;
//   // Simulate attack only if userAgent is "dos-bot"
//   if (logEntry.userAgent && logEntry.userAgent.toLowerCase().includes('dos-bot')) {
//     rps = 350;
//     unique_ips = 3;
//   }
//   const features = { features: [rps, unique_ips, 500] };
//   try {
//     const mlResponse = await axiosInstance.post(ML_SERVICE_URL, features, { timeout: 1000 });
//     return mlResponse.data?.prediction === 1;
//   } catch (error) {
//     console.error("[Backend] ML service fallback due to:", error.message);
//     // Fallback: Only treat as attack if user-agent is clearly DoS bot
//     return !!(logEntry.userAgent && logEntry.userAgent.toLowerCase().includes('dos-bot'));
//   }
// }

// function broadcastUpdate() {
//   const data = JSON.stringify({
//     mitigationActive: isMitigated,
//     isMitigated,
//     attackDetected: trafficLogs.some(log => log.isAttack && log.blocked),
//     trafficLogs: trafficLogs.slice(-500)
//   });
//   wss.clients.forEach(client => {
//     if (client.readyState === WebSocket.OPEN) client.send(data);
//   });
// }
// setInterval(broadcastUpdate, 250);

// app.get("/*", async (req, res) => {
//   let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
//   const userAgent = req.headers['user-agent'] || 'N/A';

//   // Core log object structure for each request
//   const log = {
//     ip,
//     path: req.path,
//     userAgent,
//     time: new Date().toISOString(),
//     isAttack: false,
//     blocked: false,
//     status: 200
//   };

//   // Traffic classification
//   const isMalicious = await classifyTraffic(log);
//   if (isMalicious) log.isAttack = true;

//   // Assign random IP ONLY if detected as attack
//   if (log.isAttack) {
//     log.ip = getRandomIp();
//     console.log('Attack detected! Random IP assigned:', log.ip);
//   }

//   // === BLOCKING ONLY WHEN MITIGATION ENABLED ===
//   if (isMitigated && isMalicious) {
//     log.status = 403;
//     log.blocked = true;
//     trafficLogs.push(log);
//     // Keep only logs from last one hour
//     const ONE_HOUR = 60 * 60 * 1000;
//     const now = Date.now();
//     trafficLogs = trafficLogs.filter(l => new Date(l.time).getTime() > now - ONE_HOUR);
//     return res.status(403).send("🚨 Mitigation Filter Active: Request Blocked.");
//   }

//   // === OTHERWISE, PROXY THROUGH TO VULNERABLE SITE ===
//   try {
//     const targetUrl = `${VULNERABLE_SITE}${req.path}`;
//     const response = await axiosInstance.get(targetUrl, {
//       headers: { 'User-Agent': userAgent, 'X-Forwarded-For': ip },
//       timeout: TIMEOUT_MS
//     });
//     log.status = response.status;
//     trafficLogs.push(log);
//     // Keep only logs from last one hour
//     const ONE_HOUR = 60 * 60 * 1000;
//     const now = Date.now();
//     trafficLogs = trafficLogs.filter(l => new Date(l.time).getTime() > now - ONE_HOUR);
//     return res.status(response.status).send(response.data);
//   } catch (error) {
//     log.status = 503;
//     trafficLogs.push(log);
//     // Keep only logs from last one hour
//     const ONE_HOUR = 60 * 60 * 1000;
//     const now = Date.now();
//     trafficLogs = trafficLogs.filter(l => new Date(l.time).getTime() > now - ONE_HOUR);
//     console.error("[Backend] Proxy error:", error.message);
//     return res.status(503).send("❌ Vulnerable site unavailable (503 Service Unavailable).");
//   }
// });

// app.post("/mitigate/start", (req, res) => {
//   isMitigated = true;
//   broadcastUpdate();
//   res.json({ message: "✅ Manual Mitigation activated." });
// });

// app.post("/mitigate/stop", (req, res) => {
//   isMitigated = false;
//   trafficLogs = [];
//   broadcastUpdate();
//   res.json({ message: "✅ Mitigation and logs reset." });
// });

// wss.on("connection", (ws) => {
//   broadcastUpdate();
// });

// const PORT = 5000;
// server.listen(PORT, () => {
//   console.log(`✅ Backend running on http://localhost:${PORT}`);
//   console.log(`ML Service target: ${ML_SERVICE_URL}`);
// });
