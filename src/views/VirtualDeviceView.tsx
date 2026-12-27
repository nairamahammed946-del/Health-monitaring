import React, { useState } from 'react';
import {
  Activity,
  Bluetooth,
  Camera,
  Cpu,
  Gauge,
  HeartPulse,
  Layers,
  Monitor,
  Play,
  Square,
  Thermometer,
  Wifi,
} from 'lucide-react';
import { HARDWARE_SPECS } from '../engine/simulationData';
import { HardwareComponentId, VitalReading } from '../types/health';
import { IoTDevice3D } from '../components/IoTDevice3D';
import { useLanguage } from '../i18n/LanguageContext';
import { TranslationKey } from '../i18n/translations';

interface VirtualDeviceViewProps {
  isPowered: boolean;
  reading: VitalReading;
  aiStatus: 'Normal' | 'Warning' | 'Critical';
  isModelDeployed: boolean;
  selectedComponent: HardwareComponentId;
  onSelectComponent: (id: HardwareComponentId) => void;
  onStartDevice: () => void;
  onStopDevice: () => void;
}

export const VirtualDeviceView: React.FC<VirtualDeviceViewProps> = ({
  isPowered,
  reading,
  aiStatus,
  isModelDeployed,
  selectedComponent,
  onSelectComponent,
  onStartDevice,
  onStopDevice,
}) => {
  const { t, translateStatus } = useLanguage();
  const [exploded, setExploded] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'top' | 'lcd' | 'pi' | 'sensors'>('iso');

  const activeSpec =
    HARDWARE_SPECS.find((h) => h.id === selectedComponent) ?? HARDWARE_SPECS[0];

  const presets: Array<{ id: typeof cameraPreset; label: string }> = [
    { id: 'iso', label: t('preset_iso') },
    { id: 'pi', label: t('preset_pi') },
    { id: 'lcd', label: t('preset_lcd') },
    { id: 'sensors', label: t('preset_sensors') },
    { id: 'top', label: t('preset_top') },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0b1b2e]">{t('vDeviceTitle')}</h2>
          <p className="text-xs text-slate-500">{t('vDeviceSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={isPowered ? onStopDevice : onStartDevice}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            isPowered
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'bg-[#071426] text-white hover:bg-[#0d2444]'
          }`}
        >
          {isPowered ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isPowered ? t('stopDevice') : t('startDevice')}
        </button>
      </div>

      {/* Virtual Device Overview */}
      <section className="rounded-xl bg-circuit-grid border border-navy-700/80 p-5 text-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-cyan-500/15">
          <div>
            <h3 className="text-base font-bold text-white">{t('vOverviewTitle')}</h3>
            <p className="text-xs text-cyan-200/75 mt-0.5">{t('vOverviewSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <span className={`inline-flex items-center gap-1.5 ${isPowered ? 'text-sky-300' : 'text-slate-400'}`}>
              <Bluetooth className="w-3.5 h-3.5" />
              {t('btLinkLabel')}: {isPowered ? t('connectedSim') : t('disconnectedSim')}
            </span>
            <span className={`inline-flex items-center gap-1.5 ${isPowered ? 'text-cyan-300' : 'text-slate-400'}`}>
              <Wifi className="w-3.5 h-3.5" />
              {t('wifiLinkLabel')}: {isPowered ? t('transmitting') : t('offlineSim')}
            </span>
          </div>
        </div>

        {/* Synchronized overview grid: Animated Sensors + Raspberry Pi + Live LCD + Data Transmission */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* Animated Health Sensors */}
          <div className="rounded-lg bg-[#0b1f3a]/90 border border-cyan-500/25 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-cyan-200">
                <span>{t('overviewSensorHub')}</span>
                <Activity className="w-4 h-4 text-cyan-300 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-300/80 mt-1.5 leading-relaxed">
                {t('overviewSensorHubDesc')}
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-cyan-500/15 grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
              <div className="rounded bg-[#071426] p-1.5">
                <HeartPulse className={`w-3.5 h-3.5 mx-auto ${isPowered ? 'text-rose-400' : 'text-slate-500'}`} />
                <div className="text-[11px] font-bold text-white mt-0.5 ltr-nums">
                  {isPowered ? reading.heartRate : '--'}
                </div>
              </div>
              <div className="rounded bg-[#071426] p-1.5">
                <Thermometer className={`w-3.5 h-3.5 mx-auto ${isPowered ? 'text-teal-400' : 'text-slate-500'}`} />
                <div className="text-[11px] font-bold text-white mt-0.5 ltr-nums">
                  {isPowered ? `${reading.temperature.toFixed(1)}°` : '--'}
                </div>
              </div>
              <div className="rounded bg-[#071426] p-1.5">
                <Gauge className={`w-3.5 h-3.5 mx-auto ${isPowered ? 'text-cyan-400' : 'text-slate-500'}`} />
                <div className="text-[11px] font-bold text-white mt-0.5 ltr-nums">
                  {isPowered ? reading.systolicBp : '--'}
                </div>
              </div>
            </div>
          </div>

          {/* Raspberry Pi Visualization */}
          <div className="rounded-lg bg-[#0b1f3a]/90 border border-teal-500/25 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-teal-200">
                <span>{t('overviewPiTitle')}</span>
                <Cpu className="w-4 h-4 text-teal-300 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-300/80 mt-1.5 leading-relaxed">
                {t('overviewPiDesc')}
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-teal-500/15 flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-300">TFLite Engine</span>
              <span className={isPowered ? 'text-teal-300 font-semibold' : 'text-slate-500'}>
                {isPowered ? (isModelDeployed ? t('modelActive') : t('active')) : t('standby')}
              </span>
            </div>
          </div>

          {/* Live 2x16 LCD Screen Mirror */}
          <div className="rounded-lg bg-[#0b1f3a]/90 border border-emerald-400/25 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-200">
                <span>{t('overviewLcdTitle')}</span>
                <Monitor className="w-4 h-4 text-emerald-300 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-300/80 mt-1.5 leading-relaxed">
                {t('overviewLcdDesc')}
              </p>
            </div>
            <div
              dir="ltr"
              className={`mt-3 rounded-md border-2 px-3 py-2 font-mono text-[11px] font-bold leading-relaxed transition-colors ${
                !isPowered
                  ? 'bg-[#1a2b1e] border-[#283d2c] text-[#6d8871]'
                  : aiStatus === 'Critical'
                    ? 'bg-[#f59e0b] border-[#b45309] text-[#1c1002]'
                    : aiStatus === 'Warning'
                      ? 'bg-[#d9e64c] border-[#8c961e] text-[#161c04]'
                      : 'bg-[#8ef09a] border-[#287233] text-[#09230e]'
              }`}
            >
              <div>{isPowered ? `Heart Beat: ${String(reading.heartRate).padStart(3, ' ')} BPM` : 'POWER OFF - STANDBY'}</div>
              <div>
                {isPowered
                  ? `${reading.temperature.toFixed(1)}C  ${reading.systolicBp}/${reading.diastolicBp}  ${isModelDeployed ? (aiStatus === 'Normal' ? 'OK' : aiStatus === 'Warning' ? 'WRN' : 'ALT') : 'RAW'}`
                  : '--- / ---  --'}
              </div>
            </div>
          </div>

          {/* Animated Data Transmission */}
          <div className="rounded-lg bg-[#0b1f3a]/90 border border-cyan-500/25 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-cyan-200">
                <span>{t('overviewTransmissionTitle')}</span>
                <Wifi className="w-4 h-4 text-cyan-300 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-300/80 mt-1.5 leading-relaxed">
                {t('overviewTransmissionDesc')}
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-cyan-500/15 space-y-2">
              <div className="relative h-2 w-full rounded-full bg-white/10 overflow-hidden">
                {isPowered && (
                  <div
                    className={`absolute inset-y-0 w-1/2 rounded-full animate-signal-pulse-bar ${
                      aiStatus === 'Critical'
                        ? 'bg-gradient-to-r from-transparent via-rose-400 to-transparent'
                        : 'bg-gradient-to-r from-transparent via-cyan-300 to-transparent'
                    }`}
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-300">{t('transmissionRate')}</span>
                <span className={isPowered ? 'text-cyan-300 ltr-nums' : 'text-slate-500'}>
                  {isPowered ? `${translateStatus(aiStatus)} · 0.6 Hz` : t('offlineSim')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 3D Stage + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 flex flex-col rounded-xl bg-[#071426] border border-navy-700/80 overflow-hidden min-h-[460px]">
          <div className="relative flex-1 min-h-[380px]">
            <IoTDevice3D
              isPowered={isPowered}
              reading={reading}
              aiStatus={aiStatus}
              isModelDeployed={isModelDeployed}
              selectedComponent={selectedComponent}
              onSelectComponent={onSelectComponent}
              explodedAmount={exploded}
              cameraPreset={cameraPreset}
            />
          </div>

          {/* Bottom Dock inside 3D stage (no backdrop-blur over WebGL) */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-[#091b33] border-t border-cyan-500/20 text-white">
            <div className="flex flex-wrap items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-cyan-300 me-1" />
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCameraPreset(p.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                    cameraPreset === p.id
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                      : 'bg-white/5 text-slate-300 border border-transparent hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 min-w-[200px]">
              <Layers className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <label htmlFor="explode-slider" className="text-[11px] text-slate-300 whitespace-nowrap">
                {t('explodedView')}
              </label>
              <input
                id="explode-slider"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={exploded}
                onChange={(e) => setExploded(Number(e.target.value))}
                className="w-24 accent-cyan-400"
              />
              <span className="font-mono tabular-nums text-[11px] text-cyan-200 w-8 text-end ltr-nums">
                {Math.round(exploded * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Right Side Panel */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-700" />
                <h3 className="text-sm font-bold text-[#0b1b2e]">{t('hardwareComponents')}</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">{t('modulesCount')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              {HARDWARE_SPECS.map((comp) => {
                const active = comp.id === selectedComponent;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => {
                      onSelectComponent(comp.id);
                      if (comp.id === 'lcd' || comp.id === 'potentiometer') setCameraPreset('lcd');
                      else if (comp.id === 'raspberry_pi') setCameraPreset('pi');
                      else if (comp.id === 'heart_sensor' || comp.id === 'temp_sensor' || comp.id === 'bp_module') {
                        setCameraPreset('sensors');
                      }
                    }}
                    className={`rounded-lg border px-2.5 py-2 text-start text-xs font-medium transition-colors truncate ${
                      active
                        ? 'bg-[#071426] text-cyan-200 border-[#071426]'
                        : 'bg-[#f8fbfe] text-slate-700 border-[#dbe6f1] hover:border-cyan-400'
                    }`}
                  >
                    {t(`hw_${comp.id}_short` as TranslationKey)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#dbe6f1] p-4 flex-1">
            <div className="text-[11px] font-mono text-cyan-700">
              {t(`hw_${activeSpec.id}_cat` as TranslationKey)}
            </div>
            <h3 className="text-base font-bold text-[#0b1b2e] mt-0.5">
              {t(`hw_${activeSpec.id}_name` as TranslationKey)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 ltr-nums">{activeSpec.model}</p>

            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              {t(`hw_${activeSpec.id}_desc` as TranslationKey)}
            </p>

            <dl className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{t('protocolLabel')}</dt>
                <dd className="font-mono font-medium text-[#0b1b2e] text-end ltr-nums">{activeSpec.protocol}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{t('operatingVoltage')}</dt>
                <dd className="font-mono font-medium text-[#0b1b2e] ltr-nums">{activeSpec.operatingVoltage}</dd>
              </div>
            </dl>

            <div className="mt-4 pt-3 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-700 mb-2">{t('pinConnections')}</div>
              <ul className="space-y-1.5">
                {activeSpec.pins.map((pin) => (
                  <li key={pin} dir="ltr" className="text-xs font-mono text-slate-600 bg-[#f3f7fb] rounded px-2.5 py-1.5 text-start">
                    {pin}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
