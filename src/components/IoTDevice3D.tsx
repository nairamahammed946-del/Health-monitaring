import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HardwareComponentId, VitalReading } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';
import { TranslationKey } from '../i18n/translations';

interface IoTDevice3DProps {
  isPowered: boolean;
  reading: VitalReading;
  aiStatus: 'Normal' | 'Warning' | 'Critical';
  isModelDeployed: boolean;
  selectedComponent?: HardwareComponentId | null;
  onSelectComponent?: (id: HardwareComponentId) => void;
  explodedAmount?: number; // 0..1
  cameraPreset?: 'iso' | 'top' | 'lcd' | 'pi' | 'sensors';
  compact?: boolean;
  className?: string;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c1a2e';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle circuit board grid lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.16)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, 976, 976);

  // Silkscreen labels
  ctx.fillStyle = 'rgba(148, 210, 235, 0.42)';
  ctx.font = '600 22px monospace';
  ctx.fillText('VIRTUAL IOT PROTOTYPE BOARD · DEMO HARDWARE', 52, 972);
  ctx.fillText('5V / 3.3V / I2C / 1-WIRE / UART', 620, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPiPcbTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#126e3d';
  ctx.fillRect(0, 0, 512, 360);

  // Copper traces
  ctx.strokeStyle = '#1e9e5b';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    const y = 30 + i * 16;
    ctx.moveTo(40, y);
    ctx.lineTo(160 + (i % 4) * 35, y);
    ctx.lineTo(190 + (i % 4) * 35, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(390, y + (i % 2 === 0 ? 18 : -18));
    ctx.stroke();
  }

  // White silkscreen outlines
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 488, 336);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Raspberry Pi 4B', 165, 290);
  ctx.font = '13px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('GPIO 40-PIN HEADER', 62, 74);
  ctx.fillText('TFLITE EDGE NODE', 165, 314);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeartPcbTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f6a46';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.fillStyle = '#e6fff2';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PPG PULSE', 80, 38);
  ctx.font = '13px monospace';
  ctx.fillText('OUT  VCC  GND', 22, 165);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(135, 102, 34, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBluetoothTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0e4c92';
  ctx.fillRect(0, 0, 256, 160);
  // Zig-zag gold antenna trace
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(20, 130);
  ctx.lineTo(20, 30);
  ctx.lineTo(42, 30);
  ctx.lineTo(42, 110);
  ctx.lineTo(64, 110);
  ctx.lineTo(64, 30);
  ctx.lineTo(86, 30);
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('HC-05 BT', 105, 88);
  ctx.font = '12px monospace';
  ctx.fillText('UART 9600', 105, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawLcdCanvas(
  ctx: CanvasRenderingContext2D,
  isPowered: boolean,
  reading: VitalReading,
  aiStatus: 'Normal' | 'Warning' | 'Critical',
  isModelDeployed: boolean,
  bootProgress: number
) {
  const w = 512;
  const h = 192;
  if (!isPowered) {
    ctx.fillStyle = '#1b2b1e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(130, 160, 135, 0.25)';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    ctx.fillText('POWER OFF - STANDBY', 110, 102);
    return;
  }

  // Backlight tint matching classic HD44780 LCD
  if (aiStatus === 'Critical') {
    ctx.fillStyle = '#f59e0b';
  } else if (aiStatus === 'Warning') {
    ctx.fillStyle = '#d9e64c';
  } else {
    ctx.fillStyle = '#8ef09a';
  }
  ctx.fillRect(0, 0, w, h);

  // Subtle LCD pixel matrix grid
  ctx.fillStyle = 'rgba(10, 35, 18, 0.06)';
  for (let y = 14; y < h - 10; y += 6) {
    ctx.fillRect(14, y, w - 28, 1);
  }
  for (let x = 14; x < w - 10; x += 6) {
    ctx.fillRect(x, 14, 1, h - 24);
  }

  // Inner bezel border
  ctx.strokeStyle = 'rgba(12, 42, 18, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#09230e';
  ctx.font = '700 32px "IBM Plex Mono", monospace';

  if (bootProgress < 1) {
    ctx.fillText('BOOTING RPi-IoT.', 28, 76);
    const blocks = Math.floor(bootProgress * 16);
    ctx.fillText('[' + '#'.repeat(blocks) + '.'.repeat(16 - blocks) + ']', 28, 136);
    return;
  }

  const line1 = `Heart Beat:${String(reading.heartRate).padStart(3, ' ')}  `;
  const tag = isModelDeployed ? (aiStatus === 'Normal' ? 'OK' : aiStatus === 'Warning' ? 'WRN' : 'ALT') : 'RAW';
  const line2 = `${reading.temperature.toFixed(1)}C ${reading.systolicBp}/${reading.diastolicBp} ${tag}`;

  ctx.fillText(line1, 24, 78);
  ctx.fillText(line2, 24, 138);
}

function createGaugeTexture(systolic: number, isPowered: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  drawGaugeCanvas(canvas.getContext('2d')!, systolic, isPowered);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawGaugeCanvas(ctx: CanvasRenderingContext2D, systolic: number, isPowered: boolean) {
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = isPowered ? '#f8fafc' : '#cbd5e1';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Scale arcs
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#0d9488';
  ctx.beginPath();
  ctx.arc(128, 128, 92, Math.PI * 0.78, Math.PI * 1.55);
  ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(128, 128, 92, Math.PI * 1.55, Math.PI * 1.88);
  ctx.stroke();
  ctx.strokeStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(128, 128, 92, Math.PI * 1.88, Math.PI * 2.22);
  ctx.stroke();

  // Tick marks
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
    ctx.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isPowered ? `${systolic}` : '--', 128, 186);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('mmHg', 128, 206);

  // Needle
  const norm = isPowered ? Math.max(0, Math.min(1, (systolic - 70) / 140)) : 0;
  const angle = Math.PI * 0.78 + norm * Math.PI * 1.44;
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.cos(angle) * 78, 128 + Math.sin(angle) * 78);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(128, 128, 11, 0, Math.PI * 2);
  ctx.fill();
}

export const IoTDevice3D: React.FC<IoTDevice3DProps> = ({
  isPowered,
  reading,
  aiStatus,
  isModelDeployed,
  selectedComponent = null,
  onSelectComponent,
  explodedAmount = 0,
  cameraPreset = 'iso',
  compact = false,
  className = '',
}) => {
  const { t } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<HardwareComponentId | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    isPowered,
    reading,
    aiStatus,
    isModelDeployed,
    selectedComponent,
    explodedAmount,
    cameraPreset,
  });

  const onSelectRef = useRef(onSelectComponent);
  onSelectRef.current = onSelectComponent;

  useEffect(() => {
    stateRef.current = {
      isPowered,
      reading,
      aiStatus,
      isModelDeployed,
      selectedComponent,
      explodedAmount,
      cameraPreset,
    };
  }, [isPowered, reading, aiStatus, isModelDeployed, selectedComponent, explodedAmount, cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 480, container.clientHeight || 360);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071426');
    scene.fog = new THREE.FogExp2('#071426', 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 360;
    const camera = new THREE.PerspectiveCamera(compact ? 42 : 38, width / height, 0.1, 60);
    camera.position.set(compact ? 5.6 : 6.1, compact ? 5.1 : 5.2, compact ? 6.6 : 6.9);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.2;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0.45, 0.1);
    controls.update();

    let transitionActive = false;
    let lastPreset = stateRef.current.cameraPreset;
    const onControlStart = () => {
      transitionActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight('#bce7ff', '#0a1628', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff3e0', 2.1);
    keyLight.position.set(5.5, 9.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#22d3ee', 1.35);
    rimLight.position.set(-6.5, 4.5, -5.5);
    scene.add(rimLight);

    const fillTeal = new THREE.PointLight('#14b8a6', 4.5, 16);
    fillTeal.position.set(0.5, 3.2, -3.5);
    scene.add(fillTeal);

    // Disposable resource registry
    const textures: THREE.Texture[] = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const registerTex = <T extends THREE.Texture>(t: T): T => {
      t.anisotropy = maxAniso;
      textures.push(t);
      return t;
    };

    const pickables: Array<{ obj: THREE.Object3D; id: HardwareComponentId; label: string }> = [];
    const markPickable = (group: THREE.Group, id: HardwareComponentId, label: string) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.hwId = id;
          child.userData.hwLabel = label;
        }
      });
      pickables.push({ obj: group, id, label });
    };

    // Main assembly root
    const root = new THREE.Group();
    scene.add(root);

    // Studio floor contact shadow plane
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#061120',
      roughness: 0.92,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.22;
    floor.receiveShadow = true;
    scene.add(floor);

    // Prototype Workbench Base Plate
    const baseTex = registerTex(createBenchGridTexture());
    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.16, 4.5),
      [
        new THREE.MeshStandardMaterial({ color: '#142942', roughness: 0.4, metalness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: '#142942', roughness: 0.4, metalness: 0.65 }),
        new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.55, metalness: 0.25 }),
        new THREE.MeshStandardMaterial({ color: '#091525', roughness: 0.7, metalness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: '#142942', roughness: 0.4, metalness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: '#142942', roughness: 0.4, metalness: 0.65 }),
      ]
    );
    basePlate.position.y = -0.08;
    basePlate.receiveShadow = true;
    basePlate.castShadow = true;
    root.add(basePlate);

    // 4 rubber feet resting flush on floor (-0.22 to -0.16)
    const footGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.06, 16);
    const footMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9, metalness: 0 });
    const footCoords: [number, number][] = [
      [-2.85, -1.9],
      [2.85, -1.9],
      [-2.85, 1.9],
      [2.85, 1.9],
    ];
    footCoords.forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(fx, -0.19, fz);
      root.add(foot);
    });

    // Selection highlight ring
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 0.96, 36),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.025;
    root.add(selectionRing);

    // Track movable groups for exploded view
    const explodeLayers: Array<{ group: THREE.Group; baseY: number; lift: number }> = [];

    // -----------------------------------------
    // 1. RASPBERRY PI 4B
    // -----------------------------------------
    const piGroup = new THREE.Group();
    piGroup.position.set(-0.9, 0.14, 0.25);
    root.add(piGroup);
    explodeLayers.push({ group: piGroup, baseY: 0.14, lift: 0.6 });

    // Brass standoffs
    const standoffMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.88, roughness: 0.25 });
    const standoffGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8);
    [[-1.08, -0.72], [1.08, -0.72], [-1.08, 0.72], [1.08, 0.72]].forEach(([sx, sz]) => {
      const st = new THREE.Mesh(standoffGeo, standoffMat);
      st.position.set(sx, -0.07, sz);
      piGroup.add(st);
    });

    const piTex = registerTex(createPiPcbTexture());
    const piBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 0.07, 1.72),
      [
        new THREE.MeshStandardMaterial({ color: '#0f5c34', roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: '#0f5c34', roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ map: piTex, roughness: 0.42, metalness: 0.1 }),
        new THREE.MeshStandardMaterial({ color: '#0d4f2c', roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: '#0f5c34', roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: '#0f5c34', roughness: 0.6 }),
      ]
    );
    piBoard.castShadow = true;
    piBoard.receiveShadow = true;
    piGroup.add(piBoard);

    // Metallic port shields (Ethernet + Dual USB stacks)
    const metalShieldMat = new THREE.MeshStandardMaterial({ color: '#d4dde6', metalness: 0.9, roughness: 0.2 });
    const eth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.42), metalShieldMat);
    eth.position.set(1.06, 0.21, -0.48);
    eth.castShadow = true;
    piGroup.add(eth);

    const usb3 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.36), metalShieldMat);
    usb3.position.set(1.07, 0.22, 0.03);
    usb3.castShadow = true;
    piGroup.add(usb3);
    const usbBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.08, 0.26),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 })
    );
    usbBlue.position.set(1.29, 0.28, 0.03);
    piGroup.add(usbBlue);

    const usb2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.36), metalShieldMat);
    usb2.position.set(1.07, 0.22, 0.5);
    usb2.castShadow = true;
    piGroup.add(usb2);

    // SoC Chip + Black Anodized Finned Heatsink
    const soc = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.08, 0.54),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.24 })
    );
    soc.position.set(-0.22, 0.07, 0.06);
    piGroup.add(soc);

    const heatsinkMat = new THREE.MeshStandardMaterial({ color: '#182230', metalness: 0.78, roughness: 0.32 });
    for (let i = 0; i < 6; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.19, 0.045), heatsinkMat);
      fin.position.set(-0.22, 0.19, -0.15 + i * 0.084);
      fin.castShadow = true;
      piGroup.add(fin);
    }

    // 40-pin GPIO header using InstancedMesh
    const gpioBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.09, 0.18),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 })
    );
    gpioBase.position.set(-0.22, 0.08, -0.68);
    piGroup.add(gpioBase);

    const pinGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6);
    const pinMat = new THREE.MeshStandardMaterial({ color: '#f5c542', metalness: 0.92, roughness: 0.18 });
    const gpioPins = new THREE.InstancedMesh(pinGeo, pinMat, 40);
    const dummy = new THREE.Object3D();
    let pinIdx = 0;
    for (let col = 0; col < 20; col++) {
      for (let row = 0; row < 2; row++) {
        dummy.position.set(-0.94 + col * 0.076, 0.18, -0.71 + row * 0.06);
        dummy.updateMatrix();
        gpioPins.setMatrixAt(pinIdx++, dummy.matrix);
      }
    }
    gpioPins.computeBoundingSphere();
    piGroup.add(gpioPins);

    // PWR (Red) and ACT (Green) LEDs
    const piPwrLedMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const piPwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.05), piPwrLedMat);
    piPwrLed.position.set(-1.12, 0.055, 0.62);
    piGroup.add(piPwrLed);

    const piActLedMat = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#22c55e',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const piActLed = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.05), piActLedMat);
    piActLed.position.set(-1.12, 0.055, 0.51);
    piGroup.add(piActLed);

    // USB-C Power connector
    const usbC = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.2), metalShieldMat);
    usbC.position.set(-0.85, 0.08, 0.78);
    piGroup.add(usbC);

    markPickable(piGroup, 'raspberry_pi', 'Raspberry Pi 4B');

    // -----------------------------------------
    // 2. 2×16 BACKLIT LCD SCREEN (angled stand)
    // -----------------------------------------
    const lcdGroup = new THREE.Group();
    lcdGroup.position.set(-0.35, 1.02, -1.52);
    root.add(lcdGroup);
    explodeLayers.push({ group: lcdGroup, baseY: 1.02, lift: 1.25 });

    // Support pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.3 });
    [-1.1, 1.1].forEach((px) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.18), pillarMat);
      leg.position.set(px, -0.5, 0.08);
      leg.castShadow = true;
      lcdGroup.add(leg);
    });

    const lcdTilt = new THREE.Group();
    lcdTilt.rotation.x = -0.34;
    lcdGroup.add(lcdTilt);

    const lcdPcb = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 1.12, 0.1),
      new THREE.MeshStandardMaterial({ color: '#0f5e39', roughness: 0.48, metalness: 0.1 })
    );
    lcdPcb.castShadow = true;
    lcdTilt.add(lcdPcb);

    const lcdBezel = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.86, 0.12),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.32, metalness: 0.45 })
    );
    lcdBezel.position.set(0, -0.02, 0.06);
    lcdTilt.add(lcdBezel);

    const lcdCanvas = document.createElement('canvas');
    lcdCanvas.width = 512;
    lcdCanvas.height = 192;
    const lcdCtx = lcdCanvas.getContext('2d')!;
    drawLcdCanvas(lcdCtx, isPowered, reading, aiStatus, isModelDeployed, 1);
    const lcdTex = registerTex(new THREE.CanvasTexture(lcdCanvas));
    lcdTex.colorSpace = THREE.SRGBColorSpace;

    const lcdScreenMat = new THREE.MeshStandardMaterial({
      map: lcdTex,
      emissiveMap: lcdTex,
      emissive: new THREE.Color('#a7f3d0'),
      emissiveIntensity: isPowered ? 0.85 : 0,
      roughness: 0.16,
      metalness: 0.05,
    });
    const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 0.72), lcdScreenMat);
    lcdScreen.position.set(0, -0.02, 0.125);
    lcdTilt.add(lcdScreen);

    // 16 LCD header pins along top edge
    for (let i = 0; i < 16; i++) {
      const lpin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.08, 6),
        pinMat
      );
      lpin.rotation.x = Math.PI / 2;
      lpin.position.set(-1.05 + i * 0.14, 0.47, 0.06);
      lcdTilt.add(lpin);
    }

    markPickable(lcdGroup, 'lcd', '2×16 LCD Screen');

    // -----------------------------------------
    // 3. 10kΩ CONTRAST POTENTIOMETER (Fig 41)
    // -----------------------------------------
    const potGroup = new THREE.Group();
    potGroup.position.set(-2.35, 0.14, -0.78);
    root.add(potGroup);
    explodeLayers.push({ group: potGroup, baseY: 0.14, lift: 0.45 });

    const potBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.42),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.42, metalness: 0.15 })
    );
    potBody.castShadow = true;
    potGroup.add(potBody);

    const potDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.25 })
    );
    potDial.position.y = 0.18;
    potGroup.add(potDial);

    markPickable(potGroup, 'potentiometer', '10kΩ Potentiometer');

    // -----------------------------------------
    // 4. OPTICAL HEARTBEAT SENSOR (Fig 42)
    // -----------------------------------------
    const heartGroup = new THREE.Group();
    heartGroup.position.set(1.78, 0.1, 1.18);
    root.add(heartGroup);
    explodeLayers.push({ group: heartGroup, baseY: 0.1, lift: 0.55 });

    const heartTex = registerTex(createHeartPcbTexture());
    const heartPcb = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.06, 0.9),
      [
        new THREE.MeshStandardMaterial({ color: '#0d5b3c', roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: '#0d5b3c', roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ map: heartTex, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: '#0d5b3c', roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: '#0d5b3c', roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: '#0d5b3c', roughness: 0.55 }),
      ]
    );
    heartPcb.castShadow = true;
    heartGroup.add(heartPcb);

    // Optical cap / capacitor
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.35, metalness: 0.2 })
    );
    cap.position.set(-0.36, 0.17, -0.2);
    cap.castShadow = true;
    heartGroup.add(cap);

    // Glowing optical red PPG LED & light halo
    const heartLedMat = new THREE.MeshStandardMaterial({
      color: '#ff3b5c',
      emissive: '#ff1f4b',
      emissiveIntensity: 0,
      roughness: 0.18,
    });
    const heartLed = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), heartLedMat);
    heartLed.position.set(0.08, 0.08, 0.05);
    heartGroup.add(heartLed);

    const heartPointLight = new THREE.PointLight('#ff2e55', 0, 2.8);
    heartPointLight.position.set(0.08, 0.32, 0.05);
    heartGroup.add(heartPointLight);

    // Translucent fingertip pad bezel
    const padRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.032, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.75, roughness: 0.25 })
    );
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(0.08, 0.06, 0.05);
    heartGroup.add(padRing);

    markPickable(heartGroup, 'heart_sensor', 'Heartbeat Sensor');

    // -----------------------------------------
    // 5. DS18B20 TEMPERATURE PROBE (Fig 40)
    // -----------------------------------------
    const tempGroup = new THREE.Group();
    tempGroup.position.set(-1.35, 0.12, 1.56);
    root.add(tempGroup);
    explodeLayers.push({ group: tempGroup, baseY: 0.12, lift: 0.55 });

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#d8e1eb',
      metalness: 0.94,
      roughness: 0.16,
    });
    const probeCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 24), steelMat);
    probeCylinder.rotation.z = Math.PI / 2;
    probeCylinder.position.set(0.18, 0.06, 0);
    probeCylinder.castShadow = true;
    tempGroup.add(probeCylinder);

    const probeTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), steelMat);
    probeTip.position.set(0.64, 0.06, 0);
    tempGroup.add(probeTip);

    const probeSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.085, 0.34, 16),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78 })
    );
    probeSleeve.rotation.z = Math.PI / 2;
    probeSleeve.position.set(-0.36, 0.06, 0);
    tempGroup.add(probeSleeve);

    // Subtle status ring near probe base
    const tempRingMat = new THREE.MeshStandardMaterial({
      color: '#14b8a6',
      emissive: '#14b8a6',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const tempRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.018, 10, 20), tempRingMat);
    tempRing.rotation.y = Math.PI / 2;
    tempRing.position.set(-0.18, 0.06, 0);
    tempGroup.add(tempRing);

    markPickable(tempGroup, 'temp_sensor', 'DS18B20 Temp Probe');

    // -----------------------------------------
    // 6. BLOOD PRESSURE CUFF & GAUGE MODULE
    // -----------------------------------------
    const bpGroup = new THREE.Group();
    bpGroup.position.set(1.98, 0.05, -0.45);
    root.add(bpGroup);
    explodeLayers.push({ group: bpGroup, baseY: 0.05, lift: 0.7 });

    // Rolled clinical cuff housing
    const cuffMat = new THREE.MeshStandardMaterial({ color: '#173459', roughness: 0.85, metalness: 0.05 });
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.88, 28, 1, false), cuffMat);
    cuff.rotation.z = Math.PI / 2;
    cuff.position.set(0.05, 0.44, -0.18);
    cuff.castShadow = true;
    bpGroup.add(cuff);

    // Inner sleeve rim
    const cuffHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.9, 24),
      new THREE.MeshStandardMaterial({ color: '#0b1829', roughness: 0.9 })
    );
    cuffHole.rotation.z = Math.PI / 2;
    cuffHole.position.set(0.05, 0.44, -0.18);
    bpGroup.add(cuffHole);

    // Pressure gauge housing with live dial texture
    const gaugeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.86, roughness: 0.22 })
    );
    gaugeBody.rotation.x = Math.PI * 0.36;
    gaugeBody.position.set(-0.34, 0.34, 0.36);
    gaugeBody.castShadow = true;
    bpGroup.add(gaugeBody);

    const gaugeCanvas = document.createElement('canvas');
    gaugeCanvas.width = 256;
    gaugeCanvas.height = 256;
    const gaugeCtx = gaugeCanvas.getContext('2d')!;
    drawGaugeCanvas(gaugeCtx, reading.systolicBp, isPowered);
    const gaugeTex = registerTex(new THREE.CanvasTexture(gaugeCanvas));
    gaugeTex.colorSpace = THREE.SRGBColorSpace;

    const gaugeFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.31, 28),
      new THREE.MeshStandardMaterial({
        map: gaugeTex,
        emissiveMap: gaugeTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.18,
        roughness: 0.25,
      })
    );
    gaugeFace.rotation.x = -Math.PI * 0.14;
    gaugeFace.position.set(-0.34, 0.37, 0.432);
    bpGroup.add(gaugeFace);

    // Air tube connecting cuff to gauge
    const airTubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.22, 0.22),
      new THREE.Vector3(-0.18, 0.1, 0.32),
      new THREE.Vector3(-0.34, 0.24, 0.36),
    ]);
    const airTube = new THREE.Mesh(
      new THREE.TubeGeometry(airTubeCurve, 18, 0.04, 10, false),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.48, metalness: 0.05 })
    );
    bpGroup.add(airTube);

    markPickable(bpGroup, 'bp_module', 'Blood Pressure Module');

    // -----------------------------------------
    // 7. HC-05 BLUETOOTH MODULE
    // -----------------------------------------
    const btGroup = new THREE.Group();
    btGroup.position.set(0.75, 0.14, 1.56);
    root.add(btGroup);
    explodeLayers.push({ group: btGroup, baseY: 0.14, lift: 0.55 });

    const btTex = registerTex(createBluetoothTexture());
    const btPcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.06, 0.54),
      [
        new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ map: btTex, roughness: 0.38 }),
        new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: '#0c4a6e', roughness: 0.5 }),
      ]
    );
    btPcb.castShadow = true;
    btGroup.add(btPcb);

    const btLedMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const btLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), btLedMat);
    btLed.position.set(0.28, 0.07, -0.14);
    btGroup.add(btLed);

    const btGlowLight = new THREE.PointLight('#38bdf8', 0, 2.2);
    btGlowLight.position.set(0.28, 0.28, -0.14);
    btGroup.add(btGlowLight);

    markPickable(btGroup, 'bluetooth', 'Bluetooth HC-05');

    // -----------------------------------------
    // 8. WI-FI ANTENNA & INDICATOR MODULE
    // -----------------------------------------
    const wifiGroup = new THREE.Group();
    wifiGroup.position.set(-2.48, 0.1, 0.72);
    root.add(wifiGroup);
    explodeLayers.push({ group: wifiGroup, baseY: 0.1, lift: 0.85 });

    const wifiBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.18, 0.46),
      new THREE.MeshStandardMaterial({ color: '#0f2947', roughness: 0.42, metalness: 0.5 })
    );
    wifiBase.castShadow = true;
    wifiGroup.add(wifiBase);

    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.048, 1.08, 12),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48, metalness: 0.35 })
    );
    antenna.position.y = 0.62;
    antenna.castShadow = true;
    wifiGroup.add(antenna);

    const wifiLedMat = new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 0,
      roughness: 0.15,
    });
    const wifiTip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), wifiLedMat);
    wifiTip.position.y = 1.18;
    wifiGroup.add(wifiTip);

    const wifiLight = new THREE.PointLight('#22d3ee', 0, 2.5);
    wifiLight.position.y = 1.2;
    wifiGroup.add(wifiLight);

    markPickable(wifiGroup, 'wifi', 'Wi-Fi Telemetry Radio');

    // -----------------------------------------
    // CONNECTING JUMPER WIRES & DATA PARTICLES
    // -----------------------------------------
    const wireCurves: Array<{ curve: THREE.CatmullRomCurve3; color: string; isSignal: boolean }> = [
      // Heartbeat sensor -> Pi GPIO
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.22, 0.13, 1.05),
          new THREE.Vector3(0.75, 0.42, 0.8),
          new THREE.Vector3(0.2, 0.32, -0.35),
          new THREE.Vector3(-0.15, 0.28, -0.45),
        ]),
        color: '#fb7185',
        isSignal: true,
      },
      // DS18B20 -> Pi GPIO 4
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.82, 0.18, 1.56),
          new THREE.Vector3(-2.1, 0.3, 1.1),
          new THREE.Vector3(-1.55, 0.4, 0.15),
          new THREE.Vector3(-0.82, 0.3, -0.42),
        ]),
        color: '#facc15',
        isSignal: true,
      },
      // BP Module -> Pi I2C
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.48, 0.16, -0.35),
          new THREE.Vector3(0.95, 0.36, -0.88),
          new THREE.Vector3(0.25, 0.34, -0.68),
          new THREE.Vector3(-0.35, 0.28, -0.46),
        ]),
        color: '#2dd4bf',
        isSignal: true,
      },
      // Bluetooth -> Pi UART
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.5, 0.18, 1.32),
          new THREE.Vector3(0.1, 0.38, 0.92),
          new THREE.Vector3(-0.4, 0.32, 0.15),
          new THREE.Vector3(-0.52, 0.28, -0.45),
        ]),
        color: '#38bdf8',
        isSignal: true,
      },
      // Pi -> LCD harness
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.65, 0.28, -0.45),
          new THREE.Vector3(-0.65, 0.72, -1.05),
          new THREE.Vector3(-0.55, 1.35, -1.35),
        ]),
        color: '#22d3ee',
        isSignal: true,
      },
      // Potentiometer -> LCD contrast pin
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.15, 0.24, -0.78),
          new THREE.Vector3(-1.75, 0.56, -1.2),
          new THREE.Vector3(-1.25, 0.86, -1.42),
        ]),
        color: '#f97316',
        isSignal: false,
      },
      // Wi-Fi link -> Pi
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.25, 0.16, 0.68),
          new THREE.Vector3(-1.85, 0.35, 0.52),
          new THREE.Vector3(-1.35, 0.25, 0.38),
        ]),
        color: '#06b6d4',
        isSignal: true,
      },
    ];

    wireCurves.forEach(({ curve, color }) => {
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.025, 8, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.08 })
      );
      tube.castShadow = !isSoftwareGl;
      root.add(tube);
    });

    // Moving signal packets along signal wires
    const packetGeo = new THREE.SphereGeometry(0.056, 12, 10);
    const packets: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      curve: THREE.CatmullRomCurve3;
      phase: number;
      speed: number;
    }> = [];

    wireCurves.forEach((wc, idx) => {
      if (!wc.isSignal) return;
      for (let k = 0; k < 2; k++) {
        const mat = new THREE.MeshBasicMaterial({
          color: wc.color,
          transparent: true,
          opacity: 0,
        });
        const mesh = new THREE.Mesh(packetGeo, mat);
        root.add(mesh);
        packets.push({
          mesh,
          mat,
          curve: wc.curve,
          phase: k * 0.5 + idx * 0.17,
          speed: 0.45 + (idx % 3) * 0.09,
        });
      }
    });

    // Raycaster for hover + click component inspection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getIntersections = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(root.children, true);
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    let lastHoverCheck = 0;
    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      const hits = getIntersections(ev);
      const found = hits.find((h) => h.object.userData.hwId);
      if (found) {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredId(found.object.userData.hwId as HardwareComponentId);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredId(null);
      }
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const hits = getIntersections(ev);
      const found = hits.find((h) => h.object.userData.hwId);
      if (found && onSelectRef.current) {
        onSelectRef.current(found.object.userData.hwId as HardwareComponentId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Pre-compile shaders on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track dynamic LCD / Gauge redraw cadence
    let bootElapsed = isPowered ? 1.5 : 0;
    let lastPowered = isPowered;
    let lastLcdSignature = '';
    let lastGaugeBp = -1;
    let lastTime = performance.now();
    let totalTime = 0;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      totalTime += dt;

      const s = stateRef.current;

      // Detect power-on boot sequence
      if (s.isPowered && !lastPowered) {
        bootElapsed = 0;
      }
      if (!s.isPowered) {
        bootElapsed = 0;
      } else if (bootElapsed < 1.35) {
        bootElapsed += dt;
      }
      lastPowered = s.isPowered;
      const bootProgress = s.isPowered ? Math.min(1, bootElapsed / 1.15) : 0;

      // Camera preset damping
      if (s.cameraPreset !== lastPreset) {
        lastPreset = s.cameraPreset;
        transitionActive = true;
      }
      if (transitionActive) {
        if (s.cameraPreset === 'top') {
          _targetPos.set(0.05, 8.9, 1.3);
          _targetLook.set(0, 0.2, 0);
        } else if (s.cameraPreset === 'lcd') {
          _targetPos.set(-0.35, 1.55, 1.45);
          _targetLook.set(-0.35, 1.05, -1.45);
        } else if (s.cameraPreset === 'pi') {
          _targetPos.set(-0.85, 2.55, 2.4);
          _targetLook.set(-0.85, 0.25, 0.2);
        } else if (s.cameraPreset === 'sensors') {
          _targetPos.set(2.4, 2.4, 3.8);
          _targetLook.set(0.75, 0.22, 0.85);
        } else {
          _targetPos.set(compact ? 5.6 : 6.1, compact ? 5.1 : 5.2, compact ? 6.6 : 6.9);
          _targetLook.set(0, 0.45, 0.1);
        }
        const dampLambda = 6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, dampLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, dampLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, dampLambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, dampLambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, dampLambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, dampLambda, dt);
        if (camera.position.distanceTo(_targetPos) < 0.03) {
          transitionActive = false;
        }
      }

      // Exploded view layer damping
      for (const layer of explodeLayers) {
        const destY = layer.baseY + layer.lift * s.explodedAmount;
        layer.group.position.y = THREE.MathUtils.damp(layer.group.position.y, destY, 7, dt);
      }

      // Selection highlight ring
      if (s.selectedComponent) {
        const match = pickables.find((p) => p.id === s.selectedComponent);
        if (match) {
          selectionRing.position.set(match.obj.position.x, 0.035, match.obj.position.z);
          (selectionRing.material as THREE.MeshBasicMaterial).opacity =
            0.55 + Math.sin(totalTime * 4) * 0.25;
        }
      } else {
        (selectionRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      // Dynamic LCD redraw
      const lcdSig = `${s.isPowered}|${s.reading.heartRate}|${s.reading.temperature}|${s.reading.systolicBp}|${s.reading.diastolicBp}|${s.aiStatus}|${s.isModelDeployed}|${Math.floor(bootProgress * 12)}`;
      if (lcdSig !== lastLcdSignature) {
        lastLcdSignature = lcdSig;
        drawLcdCanvas(lcdCtx, s.isPowered, s.reading, s.aiStatus, s.isModelDeployed, bootProgress);
        lcdTex.needsUpdate = true;
        lcdScreenMat.emissiveIntensity = s.isPowered
          ? s.aiStatus === 'Critical'
            ? 1.05
            : 0.78
          : 0;
        lcdScreenMat.emissive.set(
          s.aiStatus === 'Critical' ? '#f59e0b' : s.aiStatus === 'Warning' ? '#d9f99d' : '#8ef09a'
        );
      }

      // Dynamic Blood Pressure gauge needle redraw
      const targetBp = s.isPowered ? s.reading.systolicBp : -1;
      if (targetBp !== lastGaugeBp) {
        lastGaugeBp = targetBp;
        drawGaugeCanvas(gaugeCtx, s.reading.systolicBp, s.isPowered);
        gaugeTex.needsUpdate = true;
      }

      // Animate LED indicators synced to BPM and state
      if (s.isPowered) {
        const bpmFreq = Math.max(0.7, s.reading.heartRate / 60);
        const beatPhase = (totalTime * bpmFreq) % 1;
        const pulse = beatPhase < 0.22 ? Math.sin((beatPhase / 0.22) * Math.PI) : 0;

        piPwrLedMat.emissiveIntensity = 1.8;
        piActLedMat.emissiveIntensity = Math.sin(totalTime * 9) > 0 ? 1.8 : 0.2;

        heartLedMat.emissiveIntensity = 0.7 + pulse * 2.8;
        heartPointLight.intensity = 0.6 + pulse * 2.4;

        tempRingMat.emissiveIntensity = s.reading.temperature >= 38 ? 2.1 : 1.0;
        tempRingMat.emissive.set(s.reading.temperature >= 38 ? '#f97316' : '#14b8a6');

        const btBlink = Math.sin(totalTime * 7.5) > -0.1 ? 2.2 : 0.25;
        btLedMat.emissiveIntensity = btBlink;
        btGlowLight.intensity = btBlink * 0.5;

        const wifiPulse = 1.0 + Math.sin(totalTime * 3.8) * 0.7;
        wifiLedMat.emissiveIntensity = wifiPulse * 1.4;
        wifiLight.intensity = wifiPulse * 0.75;
        wifiLedMat.emissive.set(s.aiStatus === 'Critical' ? '#fb7185' : '#06b6d4');
        wifiLight.color.set(s.aiStatus === 'Critical' ? '#fb7185' : '#22d3ee');
      } else {
        piPwrLedMat.emissiveIntensity = 0;
        piActLedMat.emissiveIntensity = 0;
        heartLedMat.emissiveIntensity = 0;
        heartPointLight.intensity = 0;
        tempRingMat.emissiveIntensity = 0;
        btLedMat.emissiveIntensity = 0;
        btGlowLight.intensity = 0;
        wifiLedMat.emissiveIntensity = 0;
        wifiLight.intensity = 0;
      }

      // Animate glowing signal particles traveling along jumper wires
      for (const p of packets) {
        if (s.isPowered && bootProgress >= 0.85) {
          p.phase = (p.phase + dt * p.speed * (s.aiStatus === 'Critical' ? 1.5 : 1)) % 1;
          p.curve.getPoint(p.phase, _vec3A);
          p.curve.getPoint(Math.min(1, p.phase + 0.01), _vec3B);
          p.mesh.position.copy(_vec3A);
          p.mat.opacity = 0.92;
        } else {
          p.mat.opacity = 0;
        }
      }

      // Gentle alive hover breathing when idle on compact hero preview
      if (compact && s.isPowered) {
        root.rotation.y = Math.sin(totalTime * 0.22) * 0.055;
      } else {
        root.rotation.y = THREE.MathUtils.damp(root.rotation.y, 0, 5, dt);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      textures.forEach((t) => t.dispose());
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  if (webglError) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl bg-circuit-grid border border-cyan-500/20 text-center p-6 ${className}`}
      >
        <p className="text-sm font-semibold text-white">{t('webglUnavailable')}</p>
        <p className="text-xs text-cyan-200/75 mt-1 max-w-xs">
          {t('webglFallbackBody')}
        </p>
        <div className="mt-4 rounded-lg bg-[#8ef09a] text-[#09230e] font-mono font-bold px-4 py-3 text-xs leading-relaxed ltr-nums">
          <div>{t('lcdHeartBeat')}: {isPowered ? reading.heartRate : '--'} BPM</div>
          <div>
            {isPowered ? `${reading.temperature.toFixed(1)}C · ${reading.systolicBp}/${reading.diastolicBp}` : t('lcdStandby')}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir="ltr" className={`relative w-full h-full overflow-hidden rounded-xl bg-[#071426] ${className}`}>
      <div ref={mountRef} className="w-full h-full" />
      {hoveredId && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-[#0b1f3a]/90 border border-cyan-400/35 px-2.5 py-1 text-[11px] font-medium text-cyan-100">
          {t('clickToInspect')} {t(`hw_${hoveredId}_short` as TranslationKey)}
        </div>
      )}
    </div>
  );
};
