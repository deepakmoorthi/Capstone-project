import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

import Mission from './models/Mission.js';
import Alert from './models/Alert.js';
import PassengerLog from './models/PassengerLog.js';
import TelemetrySnapshot from './models/TelemetrySnapshot.js';
import { SEED_MISSIONS, SEED_ALERTS, SEED_PASSENGERS, INITIAL_STATS } from './store/seedData.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/railbot_ops';

app.use(cors());
app.use(express.json());

// Dual-mode persistence: MongoDB via Mongoose when available, clean in-memory store fallback
let useMongo = false;
const memStore = {
  missions: [...SEED_MISSIONS],
  alerts: [...SEED_ALERTS],
  passengers: [...SEED_PASSENGERS],
  telemetry: [],
  tickets: [],
  aiStatus: {
    wheelchairMode: false,
    elderlyDetected: false,
    speedFactor: 1.0,
    recommendedPwm: 550,
    followMeActive: false,
    activeLang: 'en',
    lastTts: { text: 'System ready', lang: 'en', time: new Date().toISOString() },
  },
  slam: {
    poseX: 12,
    poseY: 12,
    yaw: 0,
    obstacles: [],
    updatedAt: new Date().toISOString(),
  },
  stats: { ...INITIAL_STATS },
};

async function initDatabase() {
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2500 });
    useMongo = true;
    console.log(`[MongoDB] Connected to ${MONGO_URI}`);

    if ((await Mission.countDocuments()) === 0) {
      await Mission.insertMany(SEED_MISSIONS);
    }
    if ((await Alert.countDocuments()) === 0) {
      await Alert.insertMany(SEED_ALERTS.map(({ id: _id, ...rest }) => rest));
    }
    if ((await PassengerLog.countDocuments()) === 0) {
      await PassengerLog.insertMany(SEED_PASSENGERS);
    }
  } catch (err) {
    useMongo = false;
    console.warn(`[MongoDB] Unavailable (${err.message}). Running with in-memory fallback store.`);
  }
}

/* ---- Health & System Status ---- */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    stack: 'MERN',
    dbMode: useMongo ? 'mongodb' : 'memory-fallback',
    robotId: 'RB-01',
    uptimeSec: Math.round(process.uptime()),
  });
});

/* ---- Missions CRUD ---- */
app.get('/api/missions', async (_req, res) => {
  try {
    const data = useMongo
      ? await Mission.find().sort({ createdAt: -1 }).limit(50).lean()
      : memStore.missions;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/missions', async (req, res) => {
  try {
    const payload = {
      missionId: req.body.missionId || `M-${String(Date.now()).slice(-4)}`,
      origin: req.body.origin || 'South Gate Dock',
      destination: req.body.destination || `Platform 5 · Coach ${req.body.coach || 'S3'}`,
      train: req.body.train || '#12626 Kerala Express',
      coach: req.body.coach || 'S3',
      passenger: req.body.passenger || 'Walk-in Passenger',
      status: req.body.status || 'IN_PROGRESS',
      scheduled: req.body.scheduled || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      duration: req.body.duration || 'Active',
      priority: req.body.priority || 'HIGH',
    };

    if (useMongo) {
      const created = await Mission.create(payload);
      return res.status(201).json(created);
    }
    memStore.missions.unshift(payload);
    res.status(201).json(payload);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/missions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (useMongo) {
      const updated = await Mission.findOneAndUpdate(
        { missionId: id },
        { $set: req.body },
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'Mission not found' });
      return res.json(updated);
    }
    const idx = memStore.missions.findIndex(m => m.missionId === id || m.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Mission not found' });
    memStore.missions[idx] = { ...memStore.missions[idx], ...req.body };
    res.json(memStore.missions[idx]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* ---- Alerts / Incident Audit Log ---- */
app.get('/api/alerts', async (_req, res) => {
  try {
    const data = useMongo
      ? await Alert.find().sort({ time: -1 }).limit(50).lean()
      : memStore.alerts.slice(0, 50);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/alerts', async (req, res) => {
  try {
    const payload = {
      type: req.body.type || 'info',
      msg: req.body.msg || 'Event logged',
      icon: req.body.icon || '📌',
      source: req.body.source || 'ESP32-S3',
      time: req.body.time ? new Date(req.body.time) : new Date(),
    };

    if (useMongo) {
      const created = await Alert.create(payload);
      return res.status(201).json(created);
    }
    const item = { id: Date.now(), ...payload };
    memStore.alerts.unshift(item);
    memStore.alerts = memStore.alerts.slice(0, 50);
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* ---- Passenger Assist Records ---- */
app.get('/api/passengers', async (_req, res) => {
  try {
    const data = useMongo
      ? await PassengerLog.find().sort({ createdAt: -1 }).limit(100).lean()
      : memStore.passengers;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/passengers', async (req, res) => {
  try {
    const payload = {
      id: req.body.id || `IR-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
      name: req.body.name || 'Station Passenger',
      age: Number(req.body.age) || 45,
      category: req.body.category || 'Station Escort Assist',
      pnr: req.body.pnr || `${Math.floor(100 + Math.random() * 899)}-${Math.floor(1000000 + Math.random() * 8999999)}`,
      trainNo: req.body.trainNo || '12626',
      trainName: req.body.trainName || 'Kerala Express',
      coach: req.body.coach || 'S3',
      seat: req.body.seat || 'Berth 14 (Lower)',
      weight: req.body.weight || '12.4 kg',
      bags: Number(req.body.bags) || 2,
      pickup: req.body.pickup || 'South Gate Dock',
      destination: req.body.destination || 'Platform 5',
      tripDuration: req.body.tripDuration || '4 min 05 sec',
      time: req.body.time || 'Just now',
      status: req.body.status || 'COMPLETED',
      remarks: req.body.remarks || 'Logged via MERN Ops Console.',
    };

    if (useMongo) {
      const created = await PassengerLog.create(payload);
      return res.status(201).json(created);
    }
    memStore.passengers.unshift(payload);
    res.status(201).json(payload);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* ---- Telemetry Snapshots ---- */
app.get('/api/telemetry', async (_req, res) => {
  try {
    const data = useMongo
      ? await TelemetrySnapshot.find().sort({ createdAt: -1 }).limit(30).lean()
      : memStore.telemetry.slice(0, 30);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/telemetry', async (req, res) => {
  try {
    if (useMongo) {
      const snap = await TelemetrySnapshot.create(req.body);
      return res.status(201).json(snap);
    }
    const snap = { ...req.body, createdAt: new Date() };
    memStore.telemetry.unshift(snap);
    memStore.telemetry = memStore.telemetry.slice(0, 50);
    res.status(201).json(snap);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* ---- Operational Shift Stats ---- */
app.get('/api/stats', (_req, res) => {
  res.json(memStore.stats);
});

app.patch('/api/stats', (req, res) => {
  memStore.stats = { ...memStore.stats, ...req.body };
  res.json(memStore.stats);
});

/* ---- QR Tickets ---- */
app.get('/api/tickets', (_req, res) => {
  res.json(memStore.tickets.slice(0, 30));
});

app.post('/api/tickets', (req, res) => {
  const ticket = {
    pnr: req.body.pnr || `452-${Math.floor(1000000 + Math.random() * 8999999)}`,
    train_no: req.body.train_no || '12626',
    train_name: req.body.train_name || 'Kerala Express',
    coach: req.body.coach || 'S3',
    seat: req.body.seat || '14 (Lower)',
    platform: req.body.platform || '5',
    destination_node: req.body.destination_node || 'COACH_S3',
    passenger_name: req.body.passenger_name || 'Passenger',
    scanned_at: new Date().toISOString(),
  };
  memStore.tickets.unshift(ticket);
  memStore.tickets = memStore.tickets.slice(0, 30);
  res.status(201).json(ticket);
});

/* ---- AI Status (Wheelchair, Follow-Me, TTS) ---- */
app.get('/api/ai-status', (_req, res) => {
  res.json(memStore.aiStatus);
});

app.post('/api/ai-status', (req, res) => {
  memStore.aiStatus = { ...memStore.aiStatus, ...req.body };
  res.json(memStore.aiStatus);
});

/* ---- Indoor SLAM-Lite State ---- */
app.get('/api/slam', (_req, res) => {
  res.json(memStore.slam);
});

app.post('/api/slam', (req, res) => {
  memStore.slam = { ...memStore.slam, ...req.body, updatedAt: new Date().toISOString() };
  res.json(memStore.slam);
});

/* ---- Customer App Unified Request Endpoint ---- */
app.post('/api/customer/request', async (req, res) => {
  const { passenger, train_no, coach, platform, wheelchairMode, followMeActive, lang } = req.body;
  if (typeof wheelchairMode === 'boolean') {
    memStore.aiStatus.wheelchairMode = wheelchairMode;
    memStore.aiStatus.speedFactor = wheelchairMode ? 0.6 : 1.0;
    memStore.aiStatus.recommendedPwm = wheelchairMode ? 330 : 550;
  }
  if (typeof followMeActive === 'boolean') {
    memStore.aiStatus.followMeActive = followMeActive;
  }
  if (lang) {
    memStore.aiStatus.activeLang = lang;
  }
  const mission = {
    missionId: `M-${String(Date.now()).slice(-4)}`,
    origin: 'South Gate Dock',
    destination: `Platform ${platform || '5'} · Coach ${coach || 'S3'}`,
    train: `#${train_no || '12626'}`,
    coach: coach || 'S3',
    passenger: passenger || 'Customer App User',
    status: 'IN_PROGRESS',
    scheduled: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    duration: 'Active',
    priority: wheelchairMode ? 'PRIORITY_WC' : 'HIGH',
  };
  memStore.missions.unshift(mission);
  res.status(201).json({ mission, aiStatus: memStore.aiStatus });
});

initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`[RailBot MERN Server] Listening on http://localhost:${PORT} (DB: ${useMongo ? 'MongoDB' : 'In-Memory Fallback'})`);
  });
});
