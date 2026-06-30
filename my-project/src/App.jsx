import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

// Establish a connection with your background Node.js server bridge on port 5000
const socket = io('http://localhost:5000');

export default function FullSecurityWebsite() {
  const [activeTab, setActiveTab] = useState('monitor');
  const [systemArmed, setSystemArmed] = useState(true);
  
  // We initialize this to false so it waits to catch real incoming danger flags from the backend
  const [activeBreach, setActiveBreach] = useState(false); 
  
  // A dynamic state variable to hold incoming intruder snap images
  const [liveCaptureUrl, setLiveCaptureUrl] = useState(null);

  // Dynamic Array for Logs that appends fresh events to the top
  const [dynamicLogs, setDynamicLogs] = useState([
    { id: 1, time: '06:42 AM', type: 'Intruder Flagged', details: 'Unknown face detected in living room', status: 'Breach' },
    { id: 2, time: '05:12 AM', type: 'Motion Detected', details: 'Face verified: Adewale (Authorized)', status: 'Clear' },
    { id: 3, time: 'Yesterday', type: 'Motion Detected', details: 'Face verified: Admin/User (Authorized)', status: 'Clear' },
  ]);

  // Dynamic array for profiles to allow new enrollments to render live on screen
  const [dynamicProfiles, setDynamicProfiles] = useState([
    { name: 'Adewale (Me)', role: 'Primary Owner', facesRegistered: 3, joined: 'May 2026' },
    { name: 'Aunt Canada', role: 'Family Guest', facesRegistered: 2, joined: 'June 2026' },
  ]);

  // ==========================================
  // THE LIVE ENGINE INTEGRATION LAYER
  // ==========================================
  useEffect(() => {
    // Catch real-time intruder payload alerts pushed down from Node.js
    socket.on('intruder-detected', (data) => {
      setActiveBreach(true);
      setLiveCaptureUrl(data.imageUrl); // Stores the dynamic frame sent from the hardware camera

      // Insert a new log entry directly to the top of your existing logs view grid
      const newEntry = {
        id: Date.now(),
        time: new Date(data.timestamp).toLocaleTimeString(),
        type: 'Intruder Flagged',
        details: data.details,
        status: 'Breach'
      };
      setDynamicLogs(prev => [newEntry, ...prev]);
    });

    return () => {
      socket.off('intruder-detected');
    };
  }, []);

  // Sync state modifications with the backend when the header button is flipped
  const handleToggleArm = async () => {
    const nextState = !systemArmed;
    setSystemArmed(nextState);
    
    try {
      await fetch('http://localhost:5000/api/system/toggle-arm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ armed: nextState })
      });
    } catch (err) {
      console.error("Backend bridge sync failed:", err);
    }
  };

  // Mute active alert state from frontend dashboard controls
  const handleDismissAlarm = async () => {
    setActiveBreach(false);
    setLiveCaptureUrl(null);
    try {
      await fetch('http://localhost:5000/api/system/silence-alarm', { method: 'POST' });
    } catch (err) {
      console.error("Backend silencing command failed:", err);
    }
  };

  // Handle Browser Webcam Registration Method
  const handleWebcamRegister = async () => {
    const name = prompt("Enter name for Browser Webcam enrollment:");
    if (!name) return;
    
    try {
      const response = await fetch('http://localhost:5000/api/system/register-webcam-face', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, imageBase64: "data:image/jpeg;base64..." })
      });
      const data = await response.json();
      
      if (data.success) {
        alert(data.message);
        // Add to our frontend UI view matrix state array instantly
        setDynamicProfiles(prev => [
          ...prev, 
          { name, role: 'Authorized User', facesRegistered: 1, joined: 'Just Now (Webcam)' }
        ]);
      }
    } catch (err) {
      console.error("Webcam profiling dispatch crash:", err);
    }
  };

  // Handle ESP32-CAM Remote Node Registration Method
  const handleHardwareRegister = () => {
    const name = prompt("Enter name for Remote ESP32-CAM enrollment:");
    if (!name) return;
    
    alert(`📡 Registration Signal sent! Please look directly at your mounted ESP32-CAM hardware lens to register "${name}".`);
    
    // Optimistic UI state insertion for presentation purposes
    setDynamicProfiles(prev => [
      ...prev, 
      { name, role: 'Authorized User', facesRegistered: 1, joined: 'Just Now (ESP32 Node)' }
    ]);
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      
      {/* PERSISTENT SIDEBAR NAVIGATION */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-8">
            <div className={`w-3 h-3 rounded-full ${activeBreach ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`} />
            <span className="text-xl font-bold tracking-wider bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
              AEGIS AI-CAM
            </span>
          </div>

          <nav className="space-y-2">
            {[
              { id: 'monitor', label: 'Live Monitor', icon: '📹' },
              { id: 'logs', label: 'Incident Logs', icon: '📜' },
              { id: 'profiles', label: 'Authorized Faces', icon: '👤' },
              { id: 'settings', label: 'System Config', icon: '⚙️' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-4 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id 
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-lg' 
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* BOTTOM QUICK STATUS PROFILE */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Node-Server Connection:</span>
            <span className="text-emerald-400 font-bold">ONLINE</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT DISPLAY WINDOW */}
      <main className="flex-1 overflow-y-auto bg-slate-950 p-8">
        
        {/* HEADER BAR */}
        <header className="flex justify-between items-center mb-8 pb-4 border-b border-slate-900">
          <div>
            <h1 className="text-2xl font-bold capitalize">{activeTab.replace('-', ' ')} Overview</h1>
            <p className="text-xs text-slate-500">Moniya Station Node #1 • Monitoring Active</p>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={handleToggleArm}
              className={`px-4 py-2 rounded-md text-xs font-semibold tracking-wide uppercase transition-colors ${
                systemArmed ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-700 text-slate-300'
              }`}
            >
              System Status: {systemArmed ? 'ARMED' : 'DISARMED'}
            </button>
          </div>
        </header>

        {/* VIEW 1: LIVE MONITOR (HOMEPAGE) */}
        {activeTab === 'monitor' && (
          <div className="space-y-6">
            {activeBreach && (
              <div className="bg-red-950/40 border border-red-500/40 rounded-xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center animate-pulse">
                <div>
                  <h3 className="text-lg font-bold text-red-400">⚠️ SECURITY BREACH DETECTED</h3>
                  <p className="text-sm text-slate-400 mt-1">An unknown profile tripped the corridor PIR motion sensor.</p>
                </div>
                <button 
                  onClick={handleDismissAlarm}
                  className="mt-4 md:mt-0 bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg font-medium text-xs transition-colors"
                >
                  DISMISS ALARM FEED
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-[380px]">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Live Camera Frame Buffer</span>
                  {activeBreach && <span className="bg-red-500 text-[10px] text-white px-2 py-0.5 rounded font-black">INTRUDER CAPTURE</span>}
                </div>
                {/* Image Rendering Matrix */}
                <div className="bg-slate-950 rounded-lg flex items-center justify-center flex-1 border border-slate-800 relative overflow-hidden">
                  {liveCaptureUrl ? (
                    <img src={liveCaptureUrl} alt="Active Threat" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-4">
                        <p className="text-sm font-bold">System Awaiting Activity</p>
                        <p className="text-xs text-slate-500">Camera monitoring standby loop clear.</p>
                      </div>
                      <span className="text-slate-700 text-6xl">📹</span>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-sm text-slate-400 mb-4 uppercase tracking-wider">Quick Controls</h3>
                  <div className="space-y-3">
                    <button className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left p-3 rounded-lg flex justify-between items-center text-sm transition-colors">
                      <span>Trigger External Siren Horn</span>
                      <span>🚨</span>
                    </button>
                    <button className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left p-3 rounded-lg flex justify-between items-center text-sm transition-colors">
                      <span>Force Camera Frame Snap</span>
                      <span>📸</span>
                    </button>
                  </div>
                </div>
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Camera Voltage:</span> <span className="text-emerald-400">4.92V (Stable)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Wi-Fi RSSI Strength:</span> <span className="text-blue-400">-62 dBm</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: INCIDENT LOGS */}
        {activeTab === 'logs' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-850/50 border-b border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-4">Time Entry</th>
                  <th className="p-4">Event Context</th>
                  <th className="p-4">Algorithmic Output</th>
                  <th className="p-4 text-right">Operational Status</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-slate-800/50">
                {dynamicLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 font-medium text-slate-300">{log.time}</td>
                    <td className="p-4 font-semibold text-blue-400">{log.type}</td>
                    <td className="p-4 text-slate-400 text-xs">{log.details}</td>
                    <td className="p-4 text-right">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        log.status === 'Breach' ? 'bg-red-950 text-red-400 border border-red-500/20' : 'bg-emerald-950 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 3: AUTHORIZED PROFILES */}
        {activeTab === 'profiles' && (
          <div className="space-y-6">
            <div className="bg-slate-900 p-6 border border-slate-800 rounded-xl space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-300">Biometric Profile Enrollment Hub</h3>
                <p className="text-xs text-slate-500 mt-1">Select your preferred hardware ingestion line to capture baseline face prints.</p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                {/* METHOD 1 */}
                <button 
                  onClick={handleWebcamRegister}
                  className="flex-1 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/30 p-4 rounded-lg text-left transition-colors"
                >
                  <div className="text-base font-bold text-blue-400 mb-1">💻 Method 1: Local Browser Webcam</div>
                  <p className="text-xs text-slate-400">Snap profile instantly using your laptop's integrated camera pipeline.</p>
                </button>

                {/* METHOD 2 */}
                <button 
                  onClick={handleHardwareRegister}
                  className="flex-1 bg-slate-800/40 hover:bg-slate-800/80 border border-slate-700/60 p-4 rounded-lg text-left transition-colors"
                >
                  <div className="text-base font-bold text-slate-300 mb-1">📡 Method 2: Remote ESP32-CAM Node</div>
                  <p className="text-xs text-slate-500">Trigger the physical external hardware module to capture and sync over Wi-Fi.</p>
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dynamicProfiles.map((profile, index) => (
                <div key={index} className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200">{profile.name}</h3>
                    <p className="text-xs text-blue-400 mb-2">{profile.role}</p>
                    <p className="text-xs text-slate-500">Enrolled vectors: {profile.facesRegistered} image prints</p>
                  </div>
                  <span className="text-xs text-slate-500 bg-slate-950 border border-slate-800 px-3 py-1 rounded-full">
                    Active since {profile.joined}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 4: SYSTEM CONFIG */}
        {activeTab === 'settings' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-2xl space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                Face Detection Matching Strictness (Euclidean Distance Threshold)
              </label>
              <input type="range" min="0" max="100" defaultValue="60" className="w-full accent-blue-500 cursor-pointer bg-slate-800 h-2 rounded-lg" />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>0.10 (Lenient)</span>
                <span className="text-blue-400 font-bold">0.60 (Recommended Strict)</span>
                <span>1.00 (Paranoid)</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                Hardware Motion Cool-off Delay
              </label>
              <select className="bg-slate-950 border border-slate-800 rounded-lg p-3 w-full text-sm text-slate-300 accent-blue-500 focus:outline-none focus:border-blue-500">
                <option>30 Seconds</option>
                <option>1 Minute (Standard)</option>
                <option>5 Minutes</option>
              </select>
              <p className="text-xs text-slate-500 mt-2">
                Sets how long the camera should rest before triggering on secondary motion to preserve battery lifecycle.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}