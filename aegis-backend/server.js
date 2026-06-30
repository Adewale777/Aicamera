const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Enable CORS so your React frontend (usually on port 5173 or 3000) can talk to this backend
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Increased limit to handle incoming image data strings

// Create an HTTP server and bind Socket.io to it for real-time pushing
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allows connections from your local React dev environment
    methods: ["GET", "POST"]
  }
});

// Mock Database States (In production, this will match schemas in MongoDB)
let systemArmed = true;
let registeredFaces = [
  { name: "Adewale (Me)", features: [0.12, -0.45, 0.78] }, // Mock vector coordinate array
  { name: "Aunt Canada", features: [-0.05, 0.33, 0.61] }
];
let latestHardwareCommand = "STANDBY";

// ==========================================
// 1. HARDWARE ENDPOINTS (For ESP32-CAM)
// ==========================================

// The ESP32-CAM calls this every few seconds to check if it should turn on/off the alarm siren
app.get('/api/hardware/status', (req, res) => {
  res.json({
    armed: systemArmed,
    command: latestHardwareCommand
  });
  
  // Reset the siren command once the hardware acknowledges it
  if (latestHardwareCommand === "TRIGGER_SIREN" || latestHardwareCommand === "SHUT_OFF_SIREN") {
    latestHardwareCommand = "STANDBY";
  }
});

// The ESP32-CAM hits this endpoint when the PIR sensor detects motion and captures a burst of photos
app.post('/api/hardware/upload-frame', (req, res) => {
  const { imageBase64 } = req.body; // Raw photo string sent from camera
  
  if (!systemArmed) {
    return res.json({ status: "Ignored. System is currently disarmed." });
  }

  console.log("📸 Received image burst from ESP32-CAM. Running Face Match Analysis...");

  // AI FACE COMPARISON LOGIC (SIMULATED FOR PRESENTATION)
  // In a full build, face-api.js parses 'imageBase64' and compares vector math distances.
  const isIntruder = Math.random() > 0.5; // 50% mock chance to simulate a breach for demo

  if (isIntruder) {
    console.log("🚨 INTRUDER FLAGGED! Broadcasting alert payloads...");
    
    // 1. Set command state so the hardware sounds its physical buzzer horn next check-in
    latestHardwareCommand = "TRIGGER_SIREN";

    // 2. Instantly push the security breach event data to the React website via WebSockets
    io.emit('intruder-detected', {
      timestamp: new Date().toISOString(),
      imageUrl: imageBase64 || "https://images.unsplash.com/photo-1557597774-9d2739f85a63?q=80&w=500", // Fallback placeholder
      details: "Unknown profile tripped corridor zone check."
    });

    res.json({ matchFound: false, action: "SIREN_QUEUED" });
  } else {
    console.log("✅ Face matched with registered resident profile.");
    res.json({ matchFound: true, action: "STANDBY" });
  }
});

// ==========================================
// 2. FRONTEND ENDPOINTS (For Your React App)
// ==========================================

// React hits this to toggle the global arm state
app.post('/api/system/toggle-arm', (req, res) => {
  systemArmed = req.body.armed;
  console.log(`System state updated. Armed status: ${systemArmed}`);
  res.json({ success: true, systemArmed });
});

// React hits this when you click 'Deactivate Siren Relay' button on the screen
app.post('/api/system/silence-alarm', (req, res) => {
  latestHardwareCommand = "SHUT_OFF_SIREN";
  console.log("Stopping active alarm payload relay loop.");
  res.json({ success: true, status: "Silence command routed to edge hub" });
});

// Socket.io event loop to log when your website is actively watching the server
io.on('connection', (socket) => {
  console.log(`💻 React client connected dashboard socket session: ${socket.id}`);
  socket.on('disconnect', () => console.log('💻 Dashboard client closed window session.'));
});

// Run the unified micro-service server engine
server.listen(PORT, () => {
  console.log(`\n===================================================`);
  console.log(`🚀 AEGIS AI-CAM MIDDLEWARE HUB ONLINE ON PORT ${PORT}`);
  console.log(`🌐 Waiting for React frontend UI connections...`);
  console.log(`===================================================\n`);
});
// Add this endpoint inside your server.js file
app.post('/api/system/register-webcam-face', (req, res) => {
  const { name, imageBase64 } = req.body;
  
  if (!name || !imageBase64) {
    return res.status(400).json({ success: false, error: "Missing name or photo payload" });
  }

  console.log(`👤 Processing WEBCAM registration for: ${name}`);
  // Here, face-api.js extracts the features and saves to MongoDB
  
  res.json({ 
    success: true, 
    message: `${name} registered successfully via Web Browser Camera.` 
  });
});