import React, { useState } from 'react';

const FIRMWARE_HISTORY = [
  { version: 'v2.4.1', date: '2026-10-12', target: 'STM32 Nucleo-F401RE', size: '128 KB', status: 'ACTIVE', notes: 'PID gain tuning for smoother corridor turns' },
  { version: 'v2.4.0', date: '2026-10-08', target: 'STM32 Nucleo-F401RE', size: '126 KB', status: 'PREVIOUS', notes: 'Added ultrasonic E-Stop ISR priority elevation' },
  { version: 'v2.3.2', date: '2026-09-28', target: 'STM32 Nucleo-F401RE', size: '124 KB', status: 'ARCHIVED', notes: 'FreeRTOS 10.5 kernel update, vTaskDelay fix' },
  { version: 'v1.2.0', date: '2026-10-10', target: 'ESP32 BLE Beacon (×3)', size: '64 KB', status: 'ACTIVE', notes: 'iBeacon advertisement interval reduced to 100ms' },
  { version: 'v3.1.0', date: '2026-10-11', target: 'LilyGO T-Display-S3 (ESP32-S3)', size: '1.1 MB', status: 'ACTIVE', notes: 'A* path planner + Kalman BLE fusion improvements' },
];

export default function FirmwareUpdate() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [targetDevice, setTargetDevice] = useState('stm32');

  const handleUpload = () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setUploading(false);
          setSelectedFile(null);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 400);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

      {/* Header */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="pulse-dot pulse-blue" />
            FIRMWARE UPDATE & VERSION MANAGEMENT (TECHNICIAN)
          </div>
          <span className="badge-pill badge-indigo">ELEVATED ACCESS</span>
        </div>
        <div className="ops-card-body">
          <div className="type-body">
            Upload new firmware binaries to the STM32 microcontroller, ESP32 BLE beacons, or LilyGO T-Display-S3 navigation brain. All updates are verified with CRC32 checksum before flashing.
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>

        {/* Upload Panel */}
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">UPLOAD NEW FIRMWARE</div>
          </div>
          <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>

            <div>
              <div className="type-label" style={{ marginBottom: 'var(--space-2)' }}>TARGET DEVICE</div>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                {[
                  { id: 'stm32', label: 'STM32 Nucleo-F401RE (Motor/Sensor MCU)' },
                  { id: 'esp32', label: 'ESP32 BLE Beacons (×3)' },
                  { id: 'esp32s3', label: 'LilyGO T-Display-S3 (Nav Brain)' },
                ].map(d => (
                  <button
                    key={d.id}
                    className={`role-chip ${targetDevice === d.id ? 'active' : ''}`}
                    onClick={() => setTargetDevice(d.id)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="type-label" style={{ marginBottom: 'var(--space-2)' }}>FIRMWARE BINARY (.bin / .elf)</div>
              <div style={{
                padding: 'var(--space-6)', border: '2px dashed var(--outline)',
                borderRadius: 'var(--radius-sm)', textAlign: 'center',
                background: 'var(--surface-container-low)', cursor: 'pointer',
              }}
                onClick={() => setSelectedFile({ name: `firmware_${targetDevice}_v2.5.0.bin`, size: '132 KB' })}
              >
                {selectedFile ? (
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--signal-blue)' }}>
                      📄 {selectedFile.name}
                    </div>
                    <div className="type-caption" style={{ marginTop: 'var(--space-1)' }}>
                      Size: {selectedFile.size} · CRC32 verified
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}>📁</div>
                    <div className="type-body">Click to select firmware binary file</div>
                    <div className="type-caption">Supported: .bin, .elf, .hex</div>
                  </div>
                )}
              </div>
            </div>

            {uploading && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)', fontSize: '0.78rem' }}>
                  <span className="type-label">FLASHING PROGRESS</span>
                  <span className="font-mono" style={{ color: 'var(--signal-blue)' }}>{Math.round(uploadProgress)}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill progress-fill-blue" style={{ width: `${uploadProgress}%` }} />
                </div>
                <div className="type-caption" style={{ marginTop: 'var(--space-1)' }}>
                  {uploadProgress < 30 ? 'Verifying checksum...' : uploadProgress < 70 ? 'Writing to flash memory...' : 'Verifying integrity...'}
                </div>
              </div>
            )}

            <button className="btn btn-filled" style={{ width: '100%' }} onClick={handleUpload}
              disabled={!selectedFile || uploading}
            >
              {uploading ? '⏳ Flashing in progress...' : '⬆️ Upload & Flash Firmware'}
            </button>

            <div style={{ padding: 'var(--space-3)', background: 'var(--signal-amber-bg)', border: '1px solid var(--signal-amber-border)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem', color: '#B45309' }}>
              ⚠️ <strong>Warning:</strong> Do not power off the robot during firmware flash. Ensure battery is above 40% before proceeding. Invalid firmware will be rejected by the bootloader CRC check.
            </div>
          </div>
        </div>

        {/* Version History */}
        <div className="ops-card">
          <div className="ops-card-header">
            <div className="ops-card-title">FIRMWARE VERSION HISTORY</div>
            <span className="badge-pill badge-gray">{FIRMWARE_HISTORY.length} VERSIONS</span>
          </div>
          <div className="ops-card-body" style={{ padding: 0, maxHeight: '500px', overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  {['Version', 'Target', 'Date', 'Size', 'Status', 'Release Notes'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FIRMWARE_HISTORY.map(f => (
                  <tr key={f.version + f.target}>
                    <td className="font-mono" style={{ fontWeight: 700, color: 'var(--signal-blue)' }}>{f.version}</td>
                    <td style={{ fontSize: '0.75rem' }}>{f.target}</td>
                    <td className="font-mono">{f.date}</td>
                    <td className="font-mono">{f.size}</td>
                    <td>
                      <span className={`badge-pill ${f.status === 'ACTIVE' ? 'badge-green' : f.status === 'PREVIOUS' ? 'badge-amber' : 'badge-gray'}`}>
                        {f.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-body)', maxWidth: '200px' }}>{f.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
