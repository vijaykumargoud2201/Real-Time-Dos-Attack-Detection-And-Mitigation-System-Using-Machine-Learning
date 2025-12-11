import React, { useState, useMemo } from 'react';
import axios from 'axios';
import TrafficLine from './components/TrafficLine';
import TrafficBar from './components/TrafficBar';
import DonutChart from './components/DonutChart';
import AlertsPanel from './components/AlertsPanel';
import StatusCards from './components/StatusCards';

export default function Dashboard({ data = {}, ws }) {
  const [showBlocked, setShowBlocked] = useState(false);

  const {
    trafficLogs = [],
    isMitigated = false,
    attackDetected = false,
    siteAvailable = true,
    blockedIPs = [],
  } = data;

  const blocked = useMemo(() =>
    (trafficLogs || []).filter(log => log.isAttack && log.blocked).length,
    [trafficLogs]
  );
  const totalAttacks = useMemo(() =>
    (trafficLogs || []).filter(log => log.isAttack).length,
    [trafficLogs]
  );
  const mitigationPercent = totalAttacks > 0 ? (blocked / totalAttacks) * 100 : 0;

  const statusText = !siteAvailable && !isMitigated
    ? 'DoS ATTACK IN PROGRESS (SITE DOWN)'
    : isMitigated || attackDetected
      ? 'MITIGATION ACTIVE'
      : 'IDLE / MONITORING';

  const hasData = (trafficLogs || []).length > 0;

  const computedBlockedIPs = useMemo(() => {
    const attackLogs = (trafficLogs || []).filter(log => log.isAttack && log.ip);
    const seen = new Set();
    const ips = [];
    for (let i = attackLogs.length - 1; i >= 0 && ips.length < 10; i--) {
      const ip = attackLogs[i].ip;
      if (!seen.has(ip)) {
        seen.add(ip);
        ips.push(ip);
      }
    }
    return ips.reverse();
  }, [trafficLogs]);

  // Panel CSS classes (vertical with less padding/margin)
  const mainCard = "rounded shadow-lg p-4 mb-2";
  const targetBgClass = siteAvailable
    ? "bg-gradient-to-r from-green-700 to-green-500"
    : "bg-gradient-to-r from-red-700 to-red-500";
  const mlBgClass = attackDetected
    ? "bg-gradient-to-r from-red-600 to-yellow-500"
    : "bg-gradient-to-r from-blue-700 to-blue-500";
  const mitigationBgClass = mitigationPercent === 100
    ? "bg-gradient-to-r from-red-700 to-red-500"
    : "bg-gradient-to-r from-gray-800 to-gray-600";

  return (
    <div className="space-y-3">
      {/* Controls */}
      <div className="flex gap-3 items-center mb-1">
        <button
          onClick={() => axios.post('http://localhost:5000/mitigate/start')}
          className={`px-4 py-2 rounded font-semibold ${isMitigated ? 'bg-gray-600' : 'bg-red-600 hover:bg-red-700'} text-white`}
          disabled={isMitigated}
        >
          {isMitigated ? 'Mitigation Active' : 'Manual Mitigate'}
        </button>
        <button
          onClick={() => axios.post('http://localhost:5000/mitigate/stop')}
          className="px-4 py-2 rounded bg-blue-500 hover:bg-blue-700 text-white font-semibold"
        >
          Reset System
        </button>
        <div className={"ml-auto px-4 py-2 rounded text-lg font-bold text-white " +
          (
            !siteAvailable && !isMitigated
              ? 'bg-red-600'
              : isMitigated || attackDetected
                ? 'bg-green-600'
                : 'bg-yellow-400'
          )}>
          {statusText}
        </div>
      </div>

      {/* Status Panels Vertical */}
      <div className="flex flex-col space-y-2">
        <div className={`${mainCard} ${targetBgClass} min-h-[75px]`}>
          <h3 className="text-lg font-bold text-white">Target Status</h3>
          <p className="text-2xl font-extrabold mt-1 text-white">
            {siteAvailable ? 'ONLINE' : 'DOWN'}
          </p>
          <p className="text-sm text-white/90">Traffic Flowing</p>
        </div>
        <div className={`${mainCard} ${mlBgClass} min-h-[75px]`}>
          <h3 className="text-lg font-bold text-white">ML Detection</h3>
          <p className="text-2xl font-extrabold mt-1 text-white">
            {attackDetected ? 'ALERT' : 'IDLE'}
          </p>
          <p className="text-sm text-white/90">Model Status</p>
        </div>
        <div className={`${mainCard} ${mitigationBgClass} min-h-[75px]`}>
          <h3 className="font-bold text-lg mb-1 text-white">Mitigation Success</h3>
          <span style={{ color: mitigationPercent === 100 ? '#dc2626' : '#22c55e' }} className="text-2xl font-bold">
            {mitigationPercent.toFixed(2)}%
          </span>
          <span className="ml-2 text-white">Blocked Traffic</span>
        </div>
      </div>

      {/* Manual Control Section */}
      <StatusCards
        data={{
          trafficLogs,
          isMitigated,
          attackDetected,
          siteAvailable,
        }}
      />

      {/* Main Charts - remove card outer padding/minHeight and rely on chart for proper height */}
      {hasData ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="bg-gray-800 rounded shadow-lg p-2" style={{ minHeight: "320px", height: "320px" }}>
            <TrafficLine trafficLogs={trafficLogs} />
          </div>
          <div className="flex flex-col space-y-3">
            <div className="bg-gray-800 rounded shadow-lg p-2" style={{ minHeight: "100px" }}>
              <TrafficBar trafficLogs={trafficLogs} />
            </div>
            <div className="bg-gray-800 rounded shadow-lg p-2" style={{ minHeight: "210px" }}>
              <DonutChart trafficLogs={trafficLogs} isMitigated={isMitigated} />
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center p-8 text-gray-400 border border-dashed border-gray-600 rounded-lg my-2">
          <h1>Awaiting Network Traffic...</h1>
          <p>Launch the attack script to begin the simulation.</p>
        </div>
      )}

      {/* Alerts and Attack IPs - compact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-2">
        <div className="bg-gray-800 rounded shadow-lg p-3">
          <div className={`mb-2 px-2 py-1 rounded ${attackDetected ? 'bg-orange-500' : 'bg-gray-700'}`}>
            <span className="font-bold text-white">Alerts Log</span>
          </div>
          <AlertsPanel trafficLogs={trafficLogs} />
        </div>
        <div className="bg-gray-800 rounded shadow-lg p-3">
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold text-white">Detected Attack IPs (ML)</h3>
            <button onClick={() => setShowBlocked(!showBlocked)} className="text-sm text-green-400 font-semibold">
              {showBlocked ? 'Hide' : 'Show'}
            </button>
          </div>
          {showBlocked ? (
            <ul>
              {computedBlockedIPs.length === 0 && (
                <li className="text-sm text-gray-500">No attacks detected</li>
              )}
              {computedBlockedIPs.map((ip, i) => (
                <li key={i} className="text-sm text-red-400 font-mono">
                  {ip} - Detected by ML
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-sm text-gray-400">Hidden — toggle to view</div>
          )}
        </div>
      </div>
    </div>
  );
}



// import React, { useState, useMemo } from 'react';
// import axios from 'axios';
// import TrafficLine from './components/TrafficLine';
// import TrafficBar from './components/TrafficBar';
// import DonutChart from './components/DonutChart';
// import AlertsPanel from './components/AlertsPanel';
// import StatusCards from './components/StatusCards';

// // ...processRPSData, processTrafficByIP, processTrafficTypes unchanged...

// export default function Dashboard({ data = {}, ws }) {
//   const [showBlocked, setShowBlocked] = useState(false);

//   const {
//     trafficLogs = [],
//     isMitigated = false,
//     attackDetected = false,
//     siteAvailable = true,
//     blockedIPs = [],
//   } = data;

//   const blocked = useMemo(() =>
//     (trafficLogs || []).filter(log => log.isAttack && log.blocked).length,
//     [trafficLogs]
//   );
//   const totalAttacks = useMemo(() =>
//     (trafficLogs || []).filter(log => log.isAttack).length,
//     [trafficLogs]
//   );
//   const mitigationPercent = totalAttacks > 0 ? (blocked / totalAttacks) * 100 : 0;

//   const statusText = !siteAvailable && !isMitigated
//     ? 'DoS ATTACK IN PROGRESS (SITE DOWN)'
//     : isMitigated || attackDetected
//       ? 'MITIGATION ACTIVE'
//       : 'IDLE / MONITORING';

//   const hasData = (trafficLogs || []).length > 0;

//   const resetMonitoring = async () => {
//     try { await axios.post('http://localhost:5000/mitigate/stop'); }
//     catch { alert('Reset API failed.'); }
//   };
//   const triggerMitigate = async () => {
//     try { await axios.post('http://localhost:5000/mitigate/start'); }
//     catch { alert('Mitigation API failed'); }
//   };

//   // Only last 10 unique attack IPs
//   const computedBlockedIPs = useMemo(() => {
//     const attackLogs = (trafficLogs || []).filter(log => log.isAttack && log.ip);
//     const seen = new Set();
//     const ips = [];
//     for (let i = attackLogs.length - 1; i >= 0 && ips.length < 10; i--) {
//       const ip = attackLogs[i].ip;
//       if (!seen.has(ip)) {
//         seen.add(ip);
//         ips.push(ip);
//       }
//     }
//     return ips.reverse();
//   }, [trafficLogs]);

//   // Panel CSS classes
//   const mainCard = "rounded shadow-lg p-4 mb-3";
//   const targetBgClass = siteAvailable
//     ? "bg-gradient-to-r from-green-700 to-green-500"
//     : "bg-gradient-to-r from-red-700 to-red-500";
//   const mlBgClass = attackDetected
//     ? "bg-gradient-to-r from-red-600 to-yellow-500"
//     : "bg-gradient-to-r from-blue-700 to-blue-500";
//   const mitigationBgClass = mitigationPercent === 100
//     ? "bg-gradient-to-r from-red-700 to-red-500"
//     : "bg-gradient-to-r from-gray-800 to-gray-600";

//   return (
//     <div className="space-y-4">
//       {/* Controls */}
//       <div className="flex gap-4 items-center mb-1">
//         <button
//           onClick={triggerMitigate}
//           className={`px-4 py-2 rounded font-semibold ${isMitigated ? 'bg-gray-600' : 'bg-red-600 hover:bg-red-700'} text-white`}
//           disabled={isMitigated}
//         >
//           {isMitigated ? 'Mitigation Active' : 'Manual Mitigate'}
//         </button>
//         <button
//           onClick={resetMonitoring}
//           className="px-4 py-2 rounded bg-blue-500 hover:bg-blue-700 text-white font-semibold"
//         >
//           Reset System
//         </button>
//         <div className={"ml-auto px-4 py-2 rounded text-lg font-bold text-white " +
//           (
//             !siteAvailable && !isMitigated
//               ? 'bg-red-600'
//               : isMitigated || attackDetected
//                 ? 'bg-green-600'
//                 : 'bg-yellow-400'
//           )}>
//           {statusText}
//         </div>
//       </div>

//       {/* All Status Panels VERTICALLY stacked */}
//       <div className="flex flex-col space-y-2">
//         <div className={`${mainCard} ${targetBgClass}`}>
//           <h3 className="text-lg font-bold text-white">Target Status</h3>
//           <p className="text-2xl font-extrabold mt-2 text-white">
//             {siteAvailable ? 'ONLINE' : 'DOWN'}
//           </p>
//           <p className="text-sm text-white/90">Traffic Flowing</p>
//         </div>
//         <div className={`${mainCard} ${mlBgClass}`}>
//           <h3 className="text-lg font-bold text-white">ML Detection</h3>
//           <p className="text-2xl font-extrabold mt-2 text-white">
//             {attackDetected ? 'ALERT' : 'IDLE'}
//           </p>
//           <p className="text-sm text-white/90">Model Status</p>
//         </div>
//         <div className={`${mainCard} ${mitigationBgClass}`}>
//           <h3 className="font-bold text-lg mb-2 text-white">Mitigation Success</h3>
//           <span style={{ color: mitigationPercent === 100 ? '#dc2626' : '#22c55e' }} className="text-2xl font-bold">
//             {mitigationPercent.toFixed(2)}%
//           </span>
//           <span className="ml-2 text-white">Blocked Traffic</span>
//         </div>
//       </div>

//       {/* Manual Control section */}
//       <StatusCards
//         data={{
//           trafficLogs,
//           isMitigated,
//           attackDetected,
//           siteAvailable,
//         }}
//       />

//       {/* Main Charts */}
//       {hasData ? (
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//           <div className={`bg-gray-800 ${mainCard}`} style={{ minHeight: "400px", height: "400px" }}>
//             <TrafficLine trafficLogs={trafficLogs} />
//           </div>
//           <div className="flex flex-col space-y-4">
//             <div className={`bg-gray-800 ${mainCard}`} style={{ minHeight: "128px" }}>
//               <TrafficBar trafficLogs={trafficLogs} />
//             </div>
//             <div className={`bg-gray-800 ${mainCard}`} style={{ minHeight: "250px" }}>
//               <DonutChart trafficLogs={trafficLogs} isMitigated={isMitigated} />
//             </div>
//           </div>
//         </div>
//       ) : (
//         <div className="text-center p-16 text-gray-400 border border-dashed border-gray-600 rounded-lg my-4">
//           <h1>Awaiting Network Traffic...</h1>
//           <p>Launch the attack script to begin the simulation.</p>
//         </div>
//       )}

//       {/* Alerts and Attack IPs */}
//       <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
//         <div className={`bg-gray-800 ${mainCard}`}>
//           <div className={`mb-2 px-2 py-1 rounded ${attackDetected ? 'bg-orange-500' : 'bg-gray-700'}`}>
//             <span className="font-bold text-white">Alerts Log</span>
//           </div>
//           <AlertsPanel trafficLogs={trafficLogs} />
//         </div>
//         <div className={`bg-gray-800 ${mainCard}`}>
//           <div className="flex justify-between items-center mb-3">
//             <h3 className="font-semibold text-white">Detected Attack IPs (ML)</h3>
//             <button onClick={() => setShowBlocked(!showBlocked)} className="text-sm text-green-400 font-semibold">
//               {showBlocked ? 'Hide' : 'Show'}
//             </button>
//           </div>
//           {showBlocked ? (
//             <ul>
//               {computedBlockedIPs.length === 0 && (
//                 <li className="text-sm text-gray-500">No attacks detected</li>
//               )}
//               {computedBlockedIPs.map((ip, i) => (
//                 <li key={i} className="text-sm text-red-400 font-mono">
//                   {ip} - Detected by ML
//                 </li>
//               ))}
//             </ul>
//           ) : (
//             <div className="text-sm text-gray-400">Hidden — toggle to view</div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }




// import React, { useState, useMemo } from 'react';
// import axios from 'axios';
// import TrafficLine from './components/TrafficLine';
// import TrafficBar from './components/TrafficBar';
// import DonutChart from './components/DonutChart';
// import AlertsPanel from './components/AlertsPanel';
// import StatusCards from './components/StatusCards';

// const processRPSData = (logs) => { /* ... as before ... */ };
// const processTrafficByIP = (logs) => { /* ... as before ... */ };
// const processTrafficTypes = (logs) => { /* ... as before ... */ };

// export default function Dashboard({ data = {}, ws }) {
//   const [showBlocked, setShowBlocked] = useState(false);

//   // Safe destructure
//   const {
//     trafficLogs = [],
//     isMitigated = false,
//     attackDetected = false,
//     siteAvailable = true,
//     blockedIPs = [],
//   } = data;

//   const blocked = useMemo(() =>
//     (trafficLogs || []).filter(log => log.isAttack && log.blocked).length,
//     [trafficLogs]
//   );
//   const totalAttacks = useMemo(() =>
//     (trafficLogs || []).filter(log => log.isAttack).length,
//     [trafficLogs]
//   );
//   const mitigationPercent = totalAttacks > 0 ? (blocked / totalAttacks) * 100 : 0;

//   const statusText = !siteAvailable && !isMitigated
//     ? 'DoS ATTACK IN PROGRESS (SITE DOWN)'
//     : isMitigated || attackDetected
//       ? 'MITIGATION ACTIVE'
//       : 'IDLE / MONITORING';

//   const hasData = (trafficLogs || []).length > 0;

//   const resetMonitoring = async () => {
//     try {
//       await axios.post('http://localhost:5000/mitigate/stop');
//     } catch { alert('Reset API failed.'); }
//   };
//   const triggerMitigate = async () => {
//     try {
//       await axios.post('http://localhost:5000/mitigate/start');
//     } catch { alert('Mitigation API failed'); }
//   };

//   // Only last 10 unique attack IPs
//   const computedBlockedIPs = useMemo(() => {
//     const attackLogs = (trafficLogs || []).filter(log => log.isAttack && log.ip);
//     const seen = new Set();
//     const ips = [];
//     for (let i = attackLogs.length - 1; i >= 0 && ips.length < 10; i--) {
//       const ip = attackLogs[i].ip;
//       if (!seen.has(ip)) {
//         seen.add(ip);
//         ips.push(ip);
//       }
//     }
//     return ips.reverse();
//   }, [trafficLogs]);

//   // --- Use static Tailwind background color classes ---
//   const targetBgClass = siteAvailable ? "bg-green-700" : "bg-red-700";
//   const mlBgClass = attackDetected ? "bg-yellow-600" : "bg-blue-700";
//   const mitigationBgClass = "bg-gray-800";

//   return (
//     <div className="space-y-6">
//       {/* Controls Bar */}
//       <div className="flex gap-3 items-center">
//         <button
//           onClick={triggerMitigate}
//           className={`px-4 py-2 rounded font-semibold ${isMitigated ? 'bg-gray-600' : 'bg-accent-red hover:bg-red-600'}`}
//           disabled={isMitigated}
//         >
//           {isMitigated ? 'Mitigation Active' : 'Manual Mitigate'}
//         </button>
//         <button
//           onClick={resetMonitoring}
//           className="px-4 py-2 rounded bg-accent-blue hover:bg-blue-600 font-semibold"
//         >
//           Reset System
//         </button>
//         <div className={`ml-auto px-4 py-2 rounded text-lg font-bold ${
//           !siteAvailable && !isMitigated
//             ? 'bg-accent-red'
//             : isMitigated || attackDetected
//               ? 'bg-accent-green'
//               : 'bg-yellow-500'
//         }`}>
//           {statusText}
//         </div>
//       </div>

//       {/* Status Panels */}
//       <div className="grid grid-cols-1 gap-6">
//         <div className={`card p-4 rounded ${targetBgClass} shadow-lg`}>
//           <h3 className="text-lg font-bold">Target Status</h3>
//           <p className="text-3xl font-extrabold mt-2">
//             {siteAvailable ? 'ONLINE' : 'DOWN'}
//           </p>
//           <p className="text-sm">Traffic Flowing</p>
//         </div>
//         <div className={`card p-4 rounded ${mlBgClass} shadow-lg`}>
//           <h3 className="text-lg font-bold">ML Detection</h3>
//           <p className="text-3xl font-extrabold mt-2">
//             {attackDetected ? 'ALERT' : 'IDLE'}
//           </p>
//           <p className="text-sm">Model Status</p>
//         </div>
//         <div className={`card p-4 rounded ${mitigationBgClass} shadow-lg`}>
//           <h3 className="font-bold text-lg mb-2">Mitigation Success</h3>
//           <span style={{ color: mitigationPercent === 100 ? '#be123c' : '#22c55e' }} className="text-3xl font-bold">
//             {mitigationPercent.toFixed(2)}%
//           </span>
//           <span className="ml-2">Blocked Traffic</span>
//         </div>
//       </div>

//       {/* Manual Control */}
//       <StatusCards
//         data={{
//           trafficLogs,
//           isMitigated,
//           attackDetected,
//           siteAvailable,
//         }}
//       />

//       {/* Main Charts */}
//       {hasData ? (
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//           <div className="card p-4 rounded bg-gray-800 shadow-lg">
//             <TrafficLine trafficLogs={trafficLogs} />
//           </div>
//           <div className="space-y-6">
//             <div className="card p-4 rounded bg-gray-800 shadow-lg">
//               <TrafficBar trafficLogs={trafficLogs} />
//             </div>
//             <div className="card p-4 rounded bg-gray-800 shadow-lg">
//               <DonutChart trafficLogs={trafficLogs} isMitigated={isMitigated} />
//             </div>
//           </div>
//         </div>
//       ) : (
//         <div className="text-center p-20 text-gray-400 border border-dashed border-gray-600 rounded-lg">
//           <h1>Awaiting Network Traffic...</h1>
//           <p>Launch the attack script to begin the simulation.</p>
//         </div>
//       )}

//       {/* Alerts and Detected IPs */}
//       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//         <div className="card p-4 rounded bg-gray-800 shadow-lg">
//           <AlertsPanel trafficLogs={trafficLogs} />
//         </div>
//         <div className="card p-4 rounded bg-gray-800 shadow-lg">
//           <div className="flex justify-between items-center mb-3">
//             <h3 className="font-semibold">Detected Attack IPs (ML)</h3>
//             <button onClick={() => setShowBlocked(!showBlocked)} className="text-sm text-accent-blue">
//               {showBlocked ? 'Hide' : 'Show'}
//             </button>
//           </div>
//           {showBlocked ? (
//             <ul>
//               {computedBlockedIPs.length === 0 && (
//                 <li className="text-sm text-gray-500">No attacks detected</li>
//               )}
//               {computedBlockedIPs.map((ip, i) => (
//                 <li key={i} className="text-sm">
//                   {ip} - Detected by ML
//                 </li>
//               ))}
//             </ul>
//           ) : (
//             <div className="text-sm text-gray-400">Hidden — toggle to view</div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }
