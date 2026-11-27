import React, { useState, useEffect } from 'react';
import { IconLuggage, IconTrain } from './Icons';
import { api } from '../services/api';

const HISTORICAL_MANIFEST = [
  {
    id: 'IR-2026-0842',
    name: 'Mrs. Kavita Sundaram',
    age: 68,
    category: 'Senior Citizen (Wheelchair Assist)',
    pnr: '428-9102481',
    trainNo: '12626',
    trainName: 'Kerala Express',
    coach: 'S3',
    seat: 'Berth 32 (Lower)',
    weight: '14.2 kg',
    bags: 2,
    pickup: 'South Gate Taxi Bay',
    destination: 'Platform 5',
    tripDuration: '4 min 18 sec',
    time: 'Today, 15:42',
    status: 'COMPLETED',
    remarks: 'Passenger safely escorted to coach. Baggage stowed below lower berth.',
  },
  {
    id: 'IR-2026-0841',
    name: 'Dr. Rajesh Mukherjee',
    age: 54,
    category: 'Heavy Luggage Support',
    pnr: '614-2391048',
    trainNo: '22119',
    trainName: 'Chennai Central Express',
    coach: 'A2',
    seat: 'Berth 18 (Window)',
    weight: '26.8 kg',
    bags: 3,
    pickup: 'Concourse Central Hall',
    destination: 'Platform 3',
    tripDuration: '3 min 52 sec',
    time: 'Today, 14:15',
    status: 'COMPLETED',
    remarks: 'Load cell verified within 30kg safety limit. Smooth transit via elevator.',
  },
  {
    id: 'IR-2026-0840',
    name: 'Mrs. Meera Patel & Infant',
    age: 32,
    category: 'Family with Stroller & Luggage',
    pnr: '891-4401928',
    trainNo: '17229',
    trainName: 'Sabari Express',
    coach: 'S1',
    seat: 'Berth 45 (Middle)',
    weight: '18.5 kg',
    bags: 2,
    pickup: 'Ticket Booking Counter',
    destination: 'Platform 7',
    tripDuration: '5 min 10 sec',
    time: 'Today, 13:05',
    status: 'COMPLETED',
    remarks: 'Ultrasonic obstacle avoidance activated 1 time for crowd crossing.',
  },
  {
    id: 'IR-2026-0839',
    name: 'Mr. Vikramaditya Rao',
    age: 72,
    category: 'Senior Citizen Walking Assist',
    pnr: '320-9948172',
    trainNo: '12626',
    trainName: 'Kerala Express',
    coach: 'B1',
    seat: 'Berth 12 (Lower)',
    weight: '9.4 kg',
    bags: 1,
    pickup: 'North Gate Concourse',
    destination: 'Platform 5',
    tripDuration: '4 min 45 sec',
    time: 'Today, 11:30',
    status: 'COMPLETED',
    remarks: 'Bilingual voice announcements broadcasted in English and Hindi.',
  },
  {
    id: 'IR-2026-0838',
    name: 'Ms. Ananya Deshmukh',
    age: 27,
    category: 'Visually Impaired Passenger',
    pnr: '781-3091823',
    trainNo: '22119',
    trainName: 'Chennai Central Express',
    coach: 'S2',
    seat: 'Berth 08 (Lower)',
    weight: '11.0 kg',
    bags: 1,
    pickup: 'Information Kiosk Desk',
    destination: 'Platform 3',
    tripDuration: '3 min 40 sec',
    time: 'Today, 09:48',
    status: 'COMPLETED',
    remarks: 'Continuous audio beacon and tactile path followed smoothly.',
  },
];

export default function PassengerLogsPage() {
  const [records, setRecords] = useState(HISTORICAL_MANIFEST);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(HISTORICAL_MANIFEST[0]);

  useEffect(() => {
    api.getPassengers()
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setRecords(data);
          setSelectedRecord(data[0]);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = records.filter(m =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.pnr.includes(searchTerm) ||
    m.trainNo.includes(searchTerm) ||
    m.coach.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Search & Header Bar */}
      <div className="ops-card">
        <div className="ops-card-header">
          <div className="ops-card-title">
            <span className="status-indicator pulse-cyan" />
            STATION ASSISTED PASSENGER REGISTRY (DAILY MANIFEST)
          </div>
          <span className="badge-pill badge-green">{filtered.length} ASSIST RECORDS ARCHIVED</span>
        </div>

        <div className="ops-card-body" style={{ padding: '14px 18px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search by Passenger Name, 10-digit PNR, Train # (e.g. 12626) or Coach..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              minWidth: '280px',
              padding: '10px 14px',
              background: '#F8FAFC',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              fontSize: '0.82rem',
              color: '#1E2532',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
            Official CRIS passenger assist verification logs
          </span>
        </div>
      </div>

      {/* Manifest Table & Selected Dossier */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '16px' }}>
        
        {/* Table of Records */}
        <div className="ops-card">
          <div className="ops-card-body" style={{ padding: '0', overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  {['Case Ref', 'Passenger Name', 'Category', 'Train & Coach', 'Baggage', 'Duration', 'Time (IST)'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isSelected = selectedRecord?.id === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedRecord(item)}
                      className={isSelected ? 'selected' : ''}
                    >
                      <td style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: '#EC3B77' }}>
                        {item.id}
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#1E2532' }}>{item.name}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748B', fontFamily: "'JetBrains Mono', monospace" }}>
                          PNR: {item.pnr}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.72rem', background: '#F1F5F9', padding: '3px 8px', borderRadius: '4px', border: '1px solid #E2E8F0', color: '#334155' }}>
                          {item.category.split('(')[0]}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#1E2532' }}>#{item.trainNo} {item.trainName}</div>
                        <div style={{ fontSize: '0.72rem', color: '#16A34A', fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>
                          Coach {item.coach} · {item.seat}
                        </div>
                      </td>
                      <td style={{ fontFamily: "'JetBrains Mono', monospace", color: '#334155' }}>
                        {item.weight} ({item.bags} pcs)
                      </td>
                      <td style={{ color: '#64748B' }}>
                        {item.tripDuration}
                      </td>
                      <td style={{ color: '#334155' }}>
                        {item.time}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Record Dossier Card */}
        {selectedRecord && (
          <div className="ops-card">
            <div className="ops-card-header">
              <div className="ops-card-title">CASE VERIFICATION RECORD</div>
              <span className="badge-pill badge-green">VERIFIED</span>
            </div>

            <div className="ops-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '12px 14px', background: '#FDF2F6', border: '1px solid #F9A8D4', borderRadius: '8px' }}>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1E2532' }}>
                  {selectedRecord.name} (Age: {selectedRecord.age})
                </div>
                <div style={{ fontSize: '0.72rem', color: '#EC3B77', fontWeight: 600, marginTop: '2px' }}>
                  {selectedRecord.category} · Ref: {selectedRecord.id}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.75rem' }}>
                <div style={{ padding: '10px', background: '#F8FAFC', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>TRAIN ALLOCATION</div>
                  <div style={{ fontWeight: 800, marginTop: '2px', color: '#1E2532' }}>#{selectedRecord.trainNo} {selectedRecord.trainName}</div>
                  <div style={{ color: '#16A34A', fontWeight: 700 }}>Coach {selectedRecord.coach} ({selectedRecord.seat})</div>
                </div>

                <div style={{ padding: '10px', background: '#F8FAFC', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>LUGGAGE MEASUREMENT</div>
                  <div style={{ fontWeight: 800, marginTop: '2px', color: '#EC3B77' }}>{selectedRecord.weight}</div>
                  <div style={{ color: '#64748B' }}>{selectedRecord.bags} Pieces Handled</div>
                </div>

                <div style={{ padding: '10px', background: '#F8FAFC', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>CONCOURSE ROUTE</div>
                  <div style={{ fontWeight: 800, marginTop: '2px', color: '#1E2532' }}>{selectedRecord.destination}</div>
                  <div style={{ color: '#64748B' }}>From {selectedRecord.pickup}</div>
                </div>

                <div style={{ padding: '10px', background: '#F8FAFC', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#64748B', fontWeight: 700 }}>TRANSIT DURATION</div>
                  <div style={{ fontWeight: 800, marginTop: '2px', color: '#D97706' }}>{selectedRecord.tripDuration}</div>
                  <div style={{ color: '#16A34A', fontWeight: 600 }}>Completed on Schedule</div>
                </div>
              </div>

              <div style={{ padding: '12px', background: '#F8FAFC', border: '1px solid var(--border-subtle)', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                  STATION SUPERVISOR OBSERVATION REMARK:
                </div>
                <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '4px', fontStyle: 'italic', lineHeight: 1.5 }}>
                  "{selectedRecord.remarks}"
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
