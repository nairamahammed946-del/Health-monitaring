import {
  HardwareSpec,
  PatientSessionRecord,
  RawDatasetRow,
  ScenarioMode,
  VitalReading,
} from '../types/health';

export const HARDWARE_SPECS: HardwareSpec[] = [
  {
    id: 'raspberry_pi',
    name: 'Raspberry Pi 4 Model B',
    shortName: 'Raspberry Pi',
    model: 'Broadcom BCM2711 · 4 GB RAM',
    category: 'Edge IoT Controller',
    description:
      'Central virtual controller running Python, Bluetooth receiver, and the quantized TensorFlow Lite inference engine to analyze sensor telemetry in real time.',
    pins: ['GPIO 4 (1-Wire Temp)', 'GPIO 14/15 (UART BT)', 'GPIO 17/27 (Pulse ADC)', 'GPIO 22–26 (LCD)'],
    protocol: 'UART · 1-Wire · I2C · Wi-Fi',
    operatingVoltage: '5.0V DC / 3.0A',
  },
  {
    id: 'heart_sensor',
    name: 'Optical Heartbeat Sensor',
    shortName: 'Heart Rate Sensor',
    model: 'Photoplethysmography (PPG) Pulse Module',
    category: 'Biometric Sensor',
    description:
      'Emits red optical light through the fingertip to measure blood volume pulse variations per heartbeat, converting analog waveforms into live BPM readings.',
    pins: ['VCC (+5V)', 'GND', 'OUT (Analog Pulse Signal)'],
    protocol: 'Analog Pulse / ADC',
    operatingVoltage: '3.3V – 5.0V DC',
  },
  {
    id: 'temp_sensor',
    name: 'DS18B20 Temperature Probe',
    shortName: 'Temp Sensor (DS)',
    model: 'Waterproof Digital 1-Wire Probe',
    category: 'Thermal Sensor',
    description:
      'Stainless-steel encapsulated digital thermometer measuring body temperature with ±0.5°C accuracy across the clinical monitoring range.',
    pins: ['Red (VDD)', 'Black (GND)', 'Yellow (DQ 1-Wire Data)'],
    protocol: '1-Wire Digital Bus',
    operatingVoltage: '3.0V – 5.5V DC',
  },
  {
    id: 'bp_module',
    name: 'Blood Pressure Cuff Module',
    shortName: 'Blood Pressure',
    model: 'Oscillometric Pressure Transducer',
    category: 'Hemodynamic Sensor',
    description:
      'Simulated inflatable cuff and piezoresistive pressure module capturing systolic and diastolic arterial pressure estimations via I2C.',
    pins: ['VCC (+5V)', 'GND', 'SDA (Data)', 'SCL (Clock)'],
    protocol: 'I2C Serial Interface',
    operatingVoltage: '5.0V DC',
  },
  {
    id: 'lcd',
    name: '2×16 Character LCD Screen',
    shortName: 'LCD Display',
    model: 'HD44780 1602 Green/Cyan Backlight',
    category: 'Local Display Output',
    description:
      'Displays live heart beat BPM, body temperature, blood pressure, and TensorFlow anomaly status directly on the virtual IoT enclosure.',
    pins: ['VSS (GND)', 'VDD (+5V)', 'VO (10k Contrast)', 'RS, E, DB4–DB7'],
    protocol: '4-bit Parallel GPIO',
    operatingVoltage: '5.0V DC',
  },
  {
    id: 'bluetooth',
    name: 'Bluetooth HC-05 Module',
    shortName: 'Bluetooth Link',
    model: 'HC-05 Class 2 Wireless Transceiver',
    category: 'Short-Range Wireless',
    description:
      'Relays wearable health sensor packets wirelessly from the body-worn sensor node to the Raspberry Pi serial UART interface.',
    pins: ['VCC (+5V)', 'GND', 'TXD → Pi RX', 'RXD ← Pi TX'],
    protocol: 'Bluetooth 2.0 + EDR / UART',
    operatingVoltage: '3.6V – 6.0V DC',
  },
  {
    id: 'wifi',
    name: 'Wi-Fi Cloud Telemetry Link',
    shortName: 'Wi-Fi Indicator',
    model: '802.11ac Dual-Band Embedded Radio',
    category: 'Network Uplink',
    description:
      'Streams classified sensor telemetry and TensorFlow anomaly alerts from the Raspberry Pi to the web monitoring dashboard.',
    pins: ['Internal SDIO Bus', '2.4 / 5 GHz PCB Antenna'],
    protocol: 'HTTPS / WebSocket (Simulated)',
    operatingVoltage: '3.3V Internal',
  },
  {
    id: 'potentiometer',
    name: '10kΩ Contrast Potentiometer',
    shortName: '10k Potentiometer',
    model: 'Trimmer Variable Resistor',
    category: 'Calibration Component',
    description:
      'Adjusts the VO contrast bias voltage on the 2×16 LCD module for crisp readability.',
    pins: ['Pin 1 (GND)', 'Pin 2 (Wiper → VO)', 'Pin 3 (+5V)'],
    protocol: 'Analog Voltage Divider',
    operatingVoltage: '5.0V DC',
  },
];

// Deterministic pseudo-random helper for repeatable demo dataset
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function gaussian(rng: () => number, mean: number, std: number): number {
  const u1 = Math.max(rng(), 1e-7);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * std;
}

export function formatClockTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function generateSimulatedReading(
  scenario: ScenarioMode,
  tick: number,
  customVitals?: {
    heartRate: number;
    temperature: number;
    systolicBp: number;
    diastolicBp: number;
    activity: number;
  }
): VitalReading {
  const now = Date.now();
  const wave = Math.sin(tick * 0.45);
  const micro = Math.sin(tick * 1.15) * 0.5;
  const jitter = () => (Math.random() - 0.5) * 2;

  let hr = 74;
  let temp = 36.8;
  let sys = 118;
  let dia = 76;
  let act = 24;
  let spo2 = 98;

  if (scenario === 'normal') {
    hr = 73 + wave * 3.5 + jitter() * 1.6;
    temp = 36.75 + wave * 0.12 + jitter() * 0.05;
    sys = 118 + wave * 2.5 + jitter() * 1.5;
    dia = 76 + micro * 2 + jitter() * 1;
    act = 28 + Math.sin(tick * 0.25) * 10 + jitter() * 2;
    spo2 = 98 + jitter() * 0.7;
  } else if (scenario === 'abnormal') {
    hr = 124 + wave * 9 + jitter() * 3.5;
    temp = 38.9 + wave * 0.25 + jitter() * 0.08;
    sys = 158 + wave * 7 + jitter() * 3;
    dia = 99 + micro * 4 + jitter() * 2;
    act = 14 + jitter() * 4;
    spo2 = 92 + wave * 1.2 + jitter() * 0.6;
  } else if (scenario === 'fever') {
    hr = 104 + wave * 4 + jitter() * 2;
    temp = 39.2 + wave * 0.18 + jitter() * 0.08;
    sys = 128 + wave * 3 + jitter() * 2;
    dia = 82 + jitter() * 1.5;
    act = 11 + jitter() * 3;
    spo2 = 95.5 + jitter() * 0.6;
  } else if (scenario === 'tachycardia') {
    hr = 138 + wave * 10 + jitter() * 4;
    temp = 37.1 + wave * 0.12 + jitter() * 0.06;
    sys = 146 + wave * 6 + jitter() * 2.5;
    dia = 94 + jitter() * 2;
    act = 62 + jitter() * 6;
    spo2 = 94 + jitter() * 0.7;
  } else if (scenario === 'hypothermia') {
    hr = 52 + wave * 2.5 + jitter() * 1.5;
    temp = 34.9 + wave * 0.15 + jitter() * 0.05;
    sys = 96 + wave * 3 + jitter() * 1.8;
    dia = 60 + jitter() * 1.5;
    act = 8 + jitter() * 2;
    spo2 = 94.5 + jitter() * 0.6;
  } else if (scenario === 'custom' && customVitals) {
    hr = customVitals.heartRate + jitter() * 0.8;
    temp = customVitals.temperature + jitter() * 0.04;
    sys = customVitals.systolicBp + jitter() * 1;
    dia = customVitals.diastolicBp + jitter() * 0.7;
    act = customVitals.activity + jitter() * 1;
    spo2 = Math.max(86, Math.min(100, 98.5 - Math.max(0, hr - 110) * 0.09 - Math.max(0, temp - 38.2) * 1.5));
  }

  return {
    id: `r-${now}-${tick}`,
    timestamp: now,
    timeLabel: formatClockTime(now),
    heartRate: Math.round(Math.max(35, Math.min(190, hr))),
    temperature: Number(Math.max(33, Math.min(42, temp)).toFixed(1)),
    systolicBp: Math.round(Math.max(75, Math.min(220, sys))),
    diastolicBp: Math.round(Math.max(45, Math.min(130, dia))),
    activity: Math.round(Math.max(0, Math.min(100, act))),
    spo2: Number(Math.max(84, Math.min(100, spo2)).toFixed(1)),
    scenario,
  };
}

export function generateInitialReadings(scenario: ScenarioMode = 'normal', count = 18): VitalReading[] {
  const list: VitalReading[] = [];
  const now = Date.now();
  for (let i = count - 1; i >= 0; i--) {
    const base = generateSimulatedReading(scenario, count - i);
    const ts = now - i * 1600;
    list.push({
      ...base,
      id: `init-${i}`,
      timestamp: ts,
      timeLabel: formatClockTime(ts),
    });
  }
  return list;
}

export function generateRawHealthDataset(count = 240, seed = 2026): RawDatasetRow[] {
  const rng = createRng(seed);
  const rows: RawDatasetRow[] = [];

  for (let i = 1; i <= count; i++) {
    const isAnomaly = rng() < 0.42;
    let hr: number | null;
    let temp: number | null;
    let sys: number | null;
    let dia: number | null;
    let act: number | null;

    if (!isAnomaly) {
      hr = Math.round(gaussian(rng, 74, 8));
      temp = Number(gaussian(rng, 36.8, 0.35).toFixed(1));
      sys = Math.round(gaussian(rng, 118, 9));
      dia = Math.round(gaussian(rng, 77, 6));
      act = Math.round(Math.max(5, Math.min(85, gaussian(rng, 38, 16))));
    } else {
      const pattern = rng();
      if (pattern < 0.4) {
        // Tachycardia & hypertension
        hr = Math.round(gaussian(rng, 122, 14));
        temp = Number(gaussian(rng, 37.8, 0.8).toFixed(1));
        sys = Math.round(gaussian(rng, 156, 14));
        dia = Math.round(gaussian(rng, 98, 9));
        act = Math.round(Math.max(0, Math.min(90, gaussian(rng, 25, 18))));
      } else if (pattern < 0.78) {
        // Fever spike
        hr = Math.round(gaussian(rng, 108, 12));
        temp = Number(gaussian(rng, 39.2, 0.55).toFixed(1));
        sys = Math.round(gaussian(rng, 134, 12));
        dia = Math.round(gaussian(rng, 86, 8));
        act = Math.round(Math.max(0, Math.min(60, gaussian(rng, 14, 10))));
      } else {
        // Bradycardia / hypothermia
        hr = Math.round(gaussian(rng, 49, 5));
        temp = Number(gaussian(rng, 35.1, 0.38).toFixed(1));
        sys = Math.round(gaussian(rng, 92, 8));
        dia = Math.round(gaussian(rng, 58, 5));
        act = Math.round(Math.max(0, Math.min(35, gaussian(rng, 9, 6))));
      }
    }

    let status: RawDatasetRow['status'] = 'valid';
    let issueNote = 'OK';

    // Inject realistic IoT dropouts (missing values)
    const dropoutRoll = rng();
    if (dropoutRoll < 0.065) {
      status = 'missing';
      const field = Math.floor(rng() * 4);
      if (field === 0) {
        hr = null;
        issueNote = 'Missing heart rate packet';
      } else if (field === 1) {
        temp = null;
        issueNote = 'Missing DS18B20 reading';
      } else if (field === 2) {
        sys = null;
        issueNote = 'Cuff dropout (Sys BP)';
      } else {
        dia = null;
        issueNote = 'Cuff dropout (Dia BP)';
      }
    } else if (dropoutRoll < 0.115) {
      // Inject extreme sensor spikes (outliers)
      status = 'outlier';
      const spikeField = Math.floor(rng() * 3);
      if (spikeField === 0) {
        hr = rng() < 0.5 ? 248 : 18;
        issueNote = 'PPG motion artifact spike';
      } else if (spikeField === 1) {
        temp = rng() < 0.5 ? 46.5 : 22.4;
        issueNote = '1-Wire CRC thermal outlier';
      } else {
        sys = rng() < 0.5 ? 275 : 42;
        issueNote = 'Pressure transducer glitch';
      }
    }

    rows.push({
      rowId: i,
      patientCode: `DEMO-${String((i % 28) + 1).padStart(3, '0')}`,
      heartRate: hr,
      temperature: temp,
      systolicBp: sys,
      diastolicBp: dia,
      activity: act,
      label: isAnomaly ? 1 : 0,
      status,
      issueNote,
    });
  }

  return rows;
}

export function createInitialPatientHistory(): PatientSessionRecord[] {
  const now = Date.now();
  return [
    {
      id: 'sess-101',
      patientCode: 'DEMO-014',
      label: 'Resting Baseline Check',
      dateLabel: 'Today · 09:40',
      timestamp: now - 1000 * 60 * 140,
      scenario: 'normal',
      avgHeartRate: 73,
      avgTemp: 36.7,
      avgSysBp: 117,
      avgDiaBp: 76,
      avgSpo2: 98.4,
      aiAnomalyScore: 11,
      outcome: 'Normal',
      durationMinutes: 15,
      notes: 'Steady sinus rhythm captured over simulated Bluetooth telemetry stream.',
      samples: [
        { step: '0m', hr: 72, temp: 36.7, sys: 116 },
        { step: '3m', hr: 74, temp: 36.7, sys: 118 },
        { step: '6m', hr: 73, temp: 36.8, sys: 117 },
        { step: '9m', hr: 71, temp: 36.7, sys: 115 },
        { step: '12m', hr: 75, temp: 36.8, sys: 119 },
        { step: '15m', hr: 73, temp: 36.7, sys: 117 },
      ],
    },
    {
      id: 'sess-102',
      patientCode: 'DEMO-008',
      label: 'Fever Anomaly Simulation',
      dateLabel: 'Today · 08:15',
      timestamp: now - 1000 * 60 * 225,
      scenario: 'fever',
      avgHeartRate: 106,
      avgTemp: 39.1,
      avgSysBp: 132,
      avgDiaBp: 84,
      avgSpo2: 95.3,
      aiAnomalyScore: 84,
      outcome: 'Critical',
      durationMinutes: 12,
      notes: 'Simulated elevated thermal curve triggered DS18B20 warning and model flag.',
      samples: [
        { step: '0m', hr: 98, temp: 38.6, sys: 128 },
        { step: '3m', hr: 103, temp: 38.9, sys: 130 },
        { step: '6m', hr: 107, temp: 39.2, sys: 134 },
        { step: '9m', hr: 111, temp: 39.4, sys: 135 },
        { step: '12m', hr: 109, temp: 39.3, sys: 133 },
      ],
    },
    {
      id: 'sess-103',
      patientCode: 'DEMO-022',
      label: 'Elevated Heart Rate Test',
      dateLabel: 'Yesterday · 19:20',
      timestamp: now - 1000 * 60 * 60 * 14,
      scenario: 'tachycardia',
      avgHeartRate: 134,
      avgTemp: 37.1,
      avgSysBp: 147,
      avgDiaBp: 94,
      avgSpo2: 94.2,
      aiAnomalyScore: 91,
      outcome: 'Critical',
      durationMinutes: 10,
      notes: 'Rapid heart rate & blood pressure spike evaluated by virtual TensorFlow model.',
      samples: [
        { step: '0m', hr: 124, temp: 37.0, sys: 140 },
        { step: '2m', hr: 131, temp: 37.1, sys: 145 },
        { step: '5m', hr: 138, temp: 37.1, sys: 150 },
        { step: '8m', hr: 141, temp: 37.2, sys: 151 },
        { step: '10m', hr: 136, temp: 37.1, sys: 149 },
      ],
    },
    {
      id: 'sess-104',
      patientCode: 'DEMO-003',
      label: 'Cold Exposure Scenario',
      dateLabel: 'Yesterday · 14:05',
      timestamp: now - 1000 * 60 * 60 * 21,
      scenario: 'hypothermia',
      avgHeartRate: 53,
      avgTemp: 35.0,
      avgSysBp: 96,
      avgDiaBp: 60,
      avgSpo2: 94.8,
      aiAnomalyScore: 72,
      outcome: 'Warning',
      durationMinutes: 18,
      notes: 'Low body temperature paired with bradycardia simulated for model recall check.',
      samples: [
        { step: '0m', hr: 56, temp: 35.3, sys: 99 },
        { step: '5m', hr: 53, temp: 35.1, sys: 96 },
        { step: '10m', hr: 51, temp: 34.9, sys: 94 },
        { step: '15m', hr: 52, temp: 34.8, sys: 95 },
        { step: '18m', hr: 53, temp: 35.0, sys: 96 },
      ],
    },
    {
      id: 'sess-105',
      patientCode: 'DEMO-019',
      label: 'Post-Exercise Recovery',
      dateLabel: '2 days ago · 17:48',
      timestamp: now - 1000 * 60 * 60 * 42,
      scenario: 'normal',
      avgHeartRate: 84,
      avgTemp: 37.0,
      avgSysBp: 124,
      avgDiaBp: 79,
      avgSpo2: 97.9,
      aiAnomalyScore: 24,
      outcome: 'Normal',
      durationMinutes: 20,
      notes: 'Gradual heart rate recovery returning to normal baseline range.',
      samples: [
        { step: '0m', hr: 96, temp: 37.2, sys: 130 },
        { step: '5m', hr: 89, temp: 37.1, sys: 126 },
        { step: '10m', hr: 83, temp: 37.0, sys: 123 },
        { step: '15m', hr: 78, temp: 36.9, sys: 120 },
        { step: '20m', hr: 75, temp: 36.9, sys: 119 },
      ],
    },
  ];
}
