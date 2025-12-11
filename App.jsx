import React, { useState, useEffect } from 'react';
import Dashboard from './Dashboard.jsx'; // Ensure this path is correct

const WS_URL = 'ws://localhost:5000';

export default function App() {
  const [dark, setDark] = useState(true);
  const [liveData, setLiveData] = useState({
    mitigationActive: false,
    isMitigated: false,
    attackDetected: false,
    trafficLogs: [],
    siteAvailable: true,
  });
  const [wsClient, setWsClient] = useState(null);

  useEffect(() => {
    let ws;
    let reconnectTimer = null;

    function connectWS() {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        console.log('🔌 WebSocket connected to backend');
        setWsClient(ws);
      };

      ws.onmessage = (message) => {
        try {
          const payload = JSON.parse(message.data);
          setLiveData(prevData => {
            const latestLog = payload.trafficLogs?.[payload.trafficLogs.length - 1];
            const siteAvailable = latestLog ? (latestLog.status !== 503) : prevData.siteAvailable;
            return {
              ...payload,
              siteAvailable: siteAvailable,
            };
          });
        } catch (e) {
          console.error("Error parsing WebSocket message:", e);
        }
      };

      ws.onclose = () => {
        console.log('❌ WebSocket disconnected. Attempting reconnect in 5s...');
        setWsClient(null);
        if (!reconnectTimer) {
          reconnectTimer = setTimeout(connectWS, 5000);
        }
      };

      ws.onerror = (e) => {
        console.error("WebSocket error:", e);
        ws.close();
      };
    }

    connectWS();

    return () => {
      if (ws) ws.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, []);

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-matte-black p-6 text-white">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">DoS Mitigation Dashboard</h1>
          <div className="flex items-center gap-3">
            <span className={`text-sm px-2 py-1 rounded-full ${wsClient ? 'bg-green-500' : 'bg-red-500'}`}>
              {wsClient ? 'Live' : 'Disconnected'}
            </span>
            <button
              onClick={() => setDark(!dark)}
              className="px-3 py-1 rounded bg-white/5 hover:bg-white/10 transition"
            >
             
            </button>
          </div>
        </header>
        <Dashboard data={liveData} ws={wsClient} />
      </div>
    </div>
  );
}
