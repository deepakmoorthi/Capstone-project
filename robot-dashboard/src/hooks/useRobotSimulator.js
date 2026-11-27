import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../services/api';

// Station map nodes (waypoints) - mirrors the A* graph on ESP32-S3 (LilyGO T-Display-S3)
const STATION_NODES = {
  ENTRANCE: { id: 'ENTRANCE', label: 'Station Entrance', x: 80, y: 380, zone: 'Concourse' },
  MAIN_HALL: { id: 'MAIN_HALL', label: 'Main Concourse Hall', x: 220, y: 320, zone: 'Concourse' },
  TICKET_COUNTER: { id: 'TICKET_COUNTER', label: 'Ticket Counter', x: 220, y: 200, zone: 'Concourse' },
  ELEVATOR_LOBBY: { id: 'ELEVATOR_LOBBY', label: 'Elevator Lobby', x: 380, y: 320, zone: 'Platform Area' },
  RAMP_TOP: { id: 'RAMP_TOP', label: 'Ramp / Overbridge', x: 380, y: 200, zone: 'Platform Area' },
  PLATFORM_5: { id: 'PLATFORM_5', label: 'Platform 5', x: 560, y: 200, zone: 'Platform Area' },
  COACH_S3: { id: 'COACH_S3', label: 'Platform 5 - Coach S3', x: 680, y: 200, zone: 'Platform Area' },
  RESTROOM: { id: 'RESTROOM', label: 'Restrooms', x: 220, y: 440, zone: 'Concourse' },
  DOCK: { id: 'DOCK', label: 'Waiting Dock (Home)', x: 80, y: 380, zone: 'Concourse' },
};

const ROUTES = {
  IDLE_TO_COACH_S3: ['ENTRANCE', 'MAIN_HALL', 'ELEVATOR_LOBBY', 'RAMP_TOP', 'PLATFORM_5', 'COACH_S3'],
  RETURN: ['COACH_S3', 'PLATFORM_5', 'RAMP_TOP', 'ELEVATOR_LOBBY', 'MAIN_HALL', 'ENTRANCE'],
};

const ROBOT_STATES = {
  IDLE: 'IDLE',
  LOAD: 'LOAD',
  PLAN: 'PLAN',
  NAVIGATE: 'NAVIGATE',
  ARRIVE: 'ARRIVE',
  RETURN: 'RETURN',
  ESTOP: 'ESTOP',
};

// BLE Beacons
const BLE_BEACONS = [
  { id: 'B01', label: 'Entrance Beacon', uuid: 'FDA5-B01', x: 80, y: 380, rssiBase: -59, zone: 'Concourse' },
  { id: 'B02', label: 'Elevator Beacon', uuid: 'FDA5-B02', x: 380, y: 320, rssiBase: -65, zone: 'Platform Area' },
  { id: 'B03', label: 'Platform 5 Beacon', uuid: 'FDA5-B03', x: 560, y: 200, rssiBase: -72, zone: 'Platform Area' },
];

function gaussianNoise(sigma = 2) {
  const u1 = Math.random();
  const u2 = Math.random();
  return sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function kalmanFilter(estimate, errorCov, measurement, Q = 0.5, R = 5) {
  const kg = errorCov / (errorCov + R);
  const newEstimate = estimate + kg * (measurement - estimate);
  const newCov = (1 - kg) * errorCov + Q;
  return { estimate: newEstimate, errorCov: newCov };
}

const ALERT_TEMPLATES = [
  { type: 'warning', msg: 'Obstacle detected at 55cm — slowing down', icon: '⚠️' },
  { type: 'info', msg: 'BLE beacon B02 signal updated (RSSI: -67 dBm)', icon: '📡' },
  { type: 'success', msg: 'AprilTag TAG_GATE_3 detected — odometry corrected', icon: '📍' },
  { type: 'info', msg: 'Zone transition: Concourse → Platform Area', icon: '🔄' },
  { type: 'warning', msg: 'Battery below 30% — consider docking soon', icon: '🔋' },
  { type: 'success', msg: 'Luggage detected: 12.4 kg — journey initiated', icon: '🧳' },
  { type: 'info', msg: 'Path recomputed via A* — 6 waypoints', icon: '🗺️' },
  { type: 'danger', msg: 'Emergency stop triggered by passenger', icon: '🛑' },
];

export function useRobotSimulator() {
  const [state, setState] = useState(ROBOT_STATES.IDLE);
  const [position, setPosition] = useState({ ...STATION_NODES.ENTRANCE, x: 80, y: 380 });
  const [routeIndex, setRouteIndex] = useState(0);
  const [isReturning, setIsReturning] = useState(false);

  const [telemetry, setTelemetry] = useState({
    batteryVoltage: 12.4,
    batteryPercent: 87,
    luggageWeight: 0,
    frontDist: 180,
    leftDist: 120,
    rightDist: 145,
    motorCurrentL: 0,
    motorCurrentR: 0,
    speedMps: 0,
    yawAngle: 0,
    uptime: 0,
    wifi: -45,
    temperature: 38,
  });

  const [bleBeacons, setBleBeacons] = useState(
    BLE_BEACONS.map(b => ({ ...b, rssi: b.rssiBase, filteredRssi: b.rssiBase, kalmanCov: 1, distance: 1 }))
  );

  const [alerts, setAlerts] = useState([
    { id: 1, type: 'info', msg: 'System boot complete — all sensors online', icon: '✅', time: new Date() },
    { id: 2, type: 'success', msg: 'FreeRTOS tasks initialized (4 tasks active)', icon: '🔧', time: new Date() },
  ]);
  const alertIdRef = useRef(3);

  const [robotStats, setRobotStats] = useState({
    totalTrips: 47,
    passengersServed: 47,
    distanceCovered: 1240,
    avgTripTime: 4.2,
    obstacleStopped: 12,
    luggageHandled: 51,
  });

  const [passenger, setPassenger] = useState(null);
  const [pathProgress, setPathProgress] = useState(0);
  const [backendStatus, setBackendStatus] = useState({ connected: false, dbMode: 'connecting' });

  const stateRef = useRef(state);
  stateRef.current = state;
  const isReturningRef = useRef(isReturning);
  isReturningRef.current = isReturning;

  // Hydrate initial alerts, stats, and health from MERN Express + MongoDB backend
  useEffect(() => {
    let active = true;
    async function syncBackend() {
      try {
        const [health, remoteAlerts, remoteStats] = await Promise.all([
          api.getHealth(),
          api.getAlerts(),
          api.getStats(),
        ]);
        if (!active) return;
        setBackendStatus({ connected: true, dbMode: health.dbMode });
        if (Array.isArray(remoteAlerts) && remoteAlerts.length > 0) {
          setAlerts(remoteAlerts);
        }
        if (remoteStats && typeof remoteStats.totalTrips === 'number') {
          setRobotStats(remoteStats);
        }
      } catch {
        if (active) setBackendStatus({ connected: false, dbMode: 'offline' });
      }
    }
    syncBackend();
    const healthTimer = setInterval(syncBackend, 15000);
    return () => {
      active = false;
      clearInterval(healthTimer);
    };
  }, []);

  const pushAlert = useCallback((template) => {
    const id = alertIdRef.current++;
    const entry = { ...template, id, time: new Date() };
    setAlerts(prev => [entry, ...prev].slice(0, 30));
    api.createAlert({ type: template.type, msg: template.msg, icon: template.icon, source: 'ESP32-S3' }).catch(() => {});
  }, []);

  const updateBeacons = useCallback((pos) => {
    setBleBeacons(prev => prev.map(b => {
      const dist = Math.sqrt((pos.x - b.x) ** 2 + (pos.y - b.y) ** 2) / 40;
      const rawRssi = b.rssiBase - 10 * 2.5 * Math.log10(Math.max(dist, 0.1)) + gaussianNoise(3);
      const kf = kalmanFilter(b.filteredRssi, b.kalmanCov, rawRssi);
      return { ...b, rssi: Math.round(rawRssi), filteredRssi: Math.round(kf.estimate), kalmanCov: kf.errorCov, distance: Math.round(dist * 10) / 10 };
    }));
  }, []);

  // Telemetry loop
  useEffect(() => {
    const t = setInterval(() => {
      setTelemetry(prev => {
        const isMoving = stateRef.current === 'NAVIGATE' || stateRef.current === 'RETURN';
        const newVolt = Math.max(10.5, prev.batteryVoltage - (isMoving ? 0.0002 : 0.00005));
        const newPct = Math.round(((newVolt - 10.5) / (12.6 - 10.5)) * 100);
        return {
          ...prev,
          batteryVoltage: Math.round(newVolt * 100) / 100,
          batteryPercent: Math.min(87, Math.max(0, newPct)),
          frontDist: isMoving ? Math.max(28, 180 - Math.random() * 30 + gaussianNoise(5)) : 200 + gaussianNoise(2),
          leftDist: isMoving ? 80 + Math.random() * 60 : 120,
          rightDist: isMoving ? 80 + Math.random() * 60 : 145,
          motorCurrentL: isMoving ? 1.8 + Math.random() * 0.8 : 0,
          motorCurrentR: isMoving ? 1.8 + Math.random() * 0.8 : 0,
          speedMps: isMoving ? 0.3 + Math.random() * 0.15 : 0,
          yawAngle: isMoving ? (prev.yawAngle + gaussianNoise(1)) % 360 : prev.yawAngle,
          uptime: prev.uptime + 1,
          temperature: 36 + Math.random() * 6,
          wifi: -40 + gaussianNoise(4),
          luggageWeight: stateRef.current === 'NAVIGATE' ? 12.4 + gaussianNoise(0.2) : 0,
        };
      });
    }, 500);
    return () => clearInterval(t);
  }, []);

  // Random alerts during navigation
  useEffect(() => {
    const t = setInterval(() => {
      if (stateRef.current === 'NAVIGATE') {
        const tmpl = ALERT_TEMPLATES[Math.floor(Math.random() * (ALERT_TEMPLATES.length - 1))];
        pushAlert(tmpl);
      }
    }, 6000);
    return () => clearInterval(t);
  }, [pushAlert]);

  // Navigation state machine
  useEffect(() => {
    if (state !== 'NAVIGATE') return;
    const route = isReturning ? ROUTES.RETURN : ROUTES.IDLE_TO_COACH_S3;

    const navTimer = setInterval(() => {
      setRouteIndex(prev => {
        const next = prev + 1;
        if (next >= route.length) {
          clearInterval(navTimer);
          if (!isReturningRef.current) {
            setState('ARRIVE');
            setPathProgress(100);
            pushAlert({ type: 'success', msg: 'Arrived at Coach S3, Platform 5!', icon: '🎯' });
            setRobotStats(s => {
              const updated = { ...s, totalTrips: s.totalTrips + 1, passengersServed: s.passengersServed + 1 };
              api.updateStats(updated).catch(() => {});
              return updated;
            });
            setTimeout(() => {
              setState('NAVIGATE');
              setIsReturning(true);
              setRouteIndex(0);
              pushAlert({ type: 'info', msg: 'Luggage removed — returning to dock', icon: '↩️' });
            }, 5000);
          } else {
            setState('IDLE');
            setIsReturning(false);
            setPassenger(null);
            setPathProgress(0);
            pushAlert({ type: 'success', msg: 'Returned to Entrance Dock — ready for next passenger', icon: '✅' });
          }
          return prev;
        }
        const nodeKey = route[next];
        const node = STATION_NODES[nodeKey];
        if (node) {
          setPosition(node);
          updateBeacons(node);
          setPathProgress(Math.round((next / (route.length - 1)) * 100));
          pushAlert({ type: 'info', msg: `Waypoint reached: ${node.label}`, icon: '📍' });
        }
        return next;
      });
    }, 4000);

    return () => clearInterval(navTimer);
  }, [state, isReturning, updateBeacons, pushAlert]);

  const startJourney = useCallback((trainNo = '12626', coachId = 'S3') => {
    setPassenger({ trainNo, coachId, startTime: new Date() });
    setState('LOAD');
    pushAlert({ type: 'info', msg: `Passenger input: Train ${trainNo}, Coach ${coachId}`, icon: '🎫' });
    api.createMission({
      train: `#${trainNo}`,
      coach: coachId,
      destination: `Platform 5 · Coach ${coachId}`,
      status: 'IN_PROGRESS',
    }).catch(() => {});
    setTimeout(() => {
      setState('PLAN');
      setRouteIndex(0);
      setIsReturning(false);
      pushAlert({ type: 'info', msg: 'A* path computed in 14ms — 6 waypoints to Coach S3', icon: '🗺️' });
      setTimeout(() => {
        setState('NAVIGATE');
        pushAlert({ type: 'success', msg: 'Motors engaged — journey started!', icon: '🚀' });
      }, 2000);
    }, 3000);
  }, [pushAlert]);

  const triggerEStop = useCallback(() => {
    setState('ESTOP');
    pushAlert({ type: 'danger', msg: 'EMERGENCY STOP triggered by operator!', icon: '🛑' });
  }, [pushAlert]);

  const resumeFromEStop = useCallback(() => {
    setState('NAVIGATE');
    pushAlert({ type: 'info', msg: 'E-Stop cleared — resuming navigation', icon: '▶️' });
  }, [pushAlert]);

  const resetRobot = useCallback(() => {
    setState('IDLE');
    setPosition({ ...STATION_NODES.ENTRANCE });
    setRouteIndex(0);
    setPassenger(null);
    setPathProgress(0);
    setIsReturning(false);
    pushAlert({ type: 'info', msg: 'Robot reset to IDLE — docked at Entrance', icon: '🔄' });
  }, [pushAlert]);

  const currentRouteArr = isReturning ? ROUTES.RETURN : ROUTES.IDLE_TO_COACH_S3;
  const currentNode = STATION_NODES[currentRouteArr[routeIndex]];
  const nextNode = STATION_NODES[currentRouteArr[Math.min(routeIndex + 1, currentRouteArr.length - 1)]];

  return {
    state,
    position,
    telemetry,
    bleBeacons,
    alerts,
    passenger,
    pathProgress,
    routeIndex,
    isReturning,
    robotStats,
    backendStatus,
    currentNode,
    nextNode,
    stationNodes: STATION_NODES,
    routes: ROUTES,
    currentRoute: currentRouteArr,
    startJourney,
    triggerEStop,
    resumeFromEStop,
    resetRobot,
    pushAlert,
  };
}
