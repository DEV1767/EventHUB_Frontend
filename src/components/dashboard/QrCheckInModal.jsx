import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  QrCode,
  Camera,
  Search,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Users,
  MapPin,
  Clock,
  Sparkles,
  Smartphone,
  RotateCcw,
  Volume2,
  Flashlight,
  Utensils
} from 'lucide-react';
import { verifyQrCheckInApi, claimMealPassApi, fetchMealStatsApi, toggleMealSlotApi } from '../../api/teams';
import { preloadEventDataApi } from '../../api/events';
import jsQR from 'jsqr';

const extractTicketLabel = (rawCode, teamData) => {
  if (teamData?.registrationNumber) return teamData.registrationNumber;
  if (teamData?.ticketId) return teamData.ticketId;
  if (typeof rawCode === 'string') {
    const trimmed = rawCode.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        return parsed.reg || parsed.regNo || parsed.registrationNumber || trimmed;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  return '';
};

export default function QrCheckInModal({
  isOpen,
  onClose,
  eventId = null,
  eventTitle = 'Campus Event Operations',
  events = [],
  foodSlots = [],
  isMealDistributionEnabled = null,
  initialPurpose = 'gate',
  onCheckInSuccess = null
}) {
  const [selectedEventId, setSelectedEventId] = useState(
    () => eventId || events[0]?._id || events[0]?.id || ''
  );
  const [scanPurpose, setScanPurpose] = useState(initialPurpose); // 'gate' | 'meal'
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [slotStats, setSlotStats] = useState(null);
  const [togglingSlot, setTogglingSlot] = useState(false);
  const [redisCacheInfo, setRedisCacheInfo] = useState({ loading: false, ready: false, totalConfirmed: 0 });

  const [scanMode, setScanMode] = useState('camera'); // 'camera' | 'manual'
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'environment' | 'user'
  const [manualInput, setManualInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null); // { team, status, message }
  const [recentCheckIns, setRecentCheckIns] = useState([]);

  const activeEventId = selectedEventId || eventId || events[0]?._id || events[0]?.id || '';
  const activeEvent =
    events.find((ev) => String(ev?._id || ev?.id) === String(activeEventId)) || null;
  const activeEventTitle = activeEvent?.title || eventTitle || 'Campus Event Operations';
  const resolvedFoodSlots =
    Array.isArray(activeEvent?.foodSlots) && activeEvent.foodSlots.length > 0
      ? activeEvent.foodSlots
      : Array.isArray(foodSlots)
        ? foodSlots
        : [];
  const resolvedMealEnabled =
    activeEvent !== null
      ? activeEvent?.isMealDistributionEnabled !== false
      : isMealDistributionEnabled !== false;
  const hasFoodSlots = resolvedFoodSlots.length > 0;

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);
  const isVerifyingRef = useRef(false);
  const lastScanRef = useRef({ code: '', at: 0 });
  const scanConfigRef = useRef({ eventId: '', purpose: 'gate', slotId: '' });
  const isMountedRef = useRef(true);

  useEffect(() => {
    scanConfigRef.current = {
      eventId: activeEventId,
      purpose: scanPurpose,
      slotId: selectedSlotId,
    };
  }, [activeEventId, scanPurpose, selectedSlotId]);

  // Sync selected event & meal slots when modal opens or props change
  useEffect(() => {
    if (!isOpen) return;
    if (eventId && (!selectedEventId || events.length === 0)) {
      setSelectedEventId(eventId);
    } else if (!selectedEventId && events[0]) {
      setSelectedEventId(events[0]._id || events[0].id || '');
    }
    setScanPurpose(initialPurpose || 'gate');
  }, [isOpen, eventId, initialPurpose]);

  useEffect(() => {
    if (resolvedFoodSlots.length > 0) {
      const stillExists = resolvedFoodSlots.some((s) => s.slotId === selectedSlotId);
      if (!stillExists) {
        const firstActive = resolvedFoodSlots.find((s) => s.isActive !== false) || resolvedFoodSlots[0];
        setSelectedSlotId(firstActive?.slotId || '');
      }
    } else {
      setSelectedSlotId('');
      if (scanPurpose === 'meal') setScanPurpose('gate');
    }
  }, [activeEventId, resolvedFoodSlots.length]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, []);

  const refreshRedisCache = async (targetId = activeEventId) => {
    if (!targetId) return;
    setRedisCacheInfo((prev) => ({ ...prev, loading: true }));
    try {
      const res = await preloadEventDataApi(targetId);
      const data = res?.data;
      if (data) {
        setRedisCacheInfo({
          loading: false,
          ready: true,
          totalConfirmed: data.totalConfirmed ?? 0,
        });
        return;
      }
    } catch {
      // Ignore preload permission/network warnings; Mongo fallback handles verification seamlessly
    }
    setRedisCacheInfo((prev) => ({ ...prev, loading: false }));
  };

  // Pre-warm confirmed team roster + meal slots + claims into Redis when scanner opens
  useEffect(() => {
    if (!isOpen || !activeEventId) return;
    refreshRedisCache(activeEventId);
  }, [isOpen, activeEventId]);

  // Fetch live meal slot stats whenever Meal scanner is active
  useEffect(() => {
    if (!isOpen || scanPurpose !== 'meal' || !activeEventId || !selectedSlotId) return;
    let active = true;
    fetchMealStatsApi(activeEventId, selectedSlotId)
      .then((res) => {
        if (active && res?.data) setSlotStats(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, scanPurpose, activeEventId, selectedSlotId]);

  // Initialize camera when entering camera mode
  useEffect(() => {
    if (isOpen && scanMode === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen, scanMode, facingMode]);

  const startCamera = async () => {
    stopCamera();
    setCameraError(null);

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraActive(false);
      setCameraError(
        'Camera API requires HTTPS (or localhost) and a supported browser. Use Manual Pass & USN Search below.'
      );
      return;
    }

    let stream = null;
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (constraintErr) {
        if (constraintErr?.name === 'OverconstrainedError' || constraintErr?.name === 'NotFoundError') {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }

      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
        await videoRef.current.play().catch(() => {});
        startBarcodeDetection();
      } else {
        stream.getTracks().forEach((track) => track.stop());
        setCameraActive(false);
        setCameraError('Unable to initialize camera preview element.');
      }
    } catch (err) {
      console.warn('Camera access warning:', err);
      setCameraActive(false);
      const errName = err?.name || '';
      if (errName === 'NotAllowedError' || errName === 'SecurityError') {
        setCameraError(
          'Camera access was blocked by browser permissions. Allow Camera in site settings and click Start Optical Camera.'
        );
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setCameraError(
          'Camera is currently being used by another app or tab. Close it and click Start Optical Camera.'
        );
      } else {
        setCameraError(
          'Camera permission was not granted or webcam is unavailable. You can use the instant Manual Pass Lookup below.'
        );
      }
    }
  };

  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Continuous QR / barcode detection using native BarcodeDetector (when QR is supported) + universal jsQR canvas fallback
  const startBarcodeDetection = async () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    let nativeDetector = null;
    if ('BarcodeDetector' in window) {
      try {
        const formats =
          typeof window.BarcodeDetector.getSupportedFormats === 'function'
            ? await window.BarcodeDetector.getSupportedFormats()
            : ['qr_code'];
        if (Array.isArray(formats) && formats.includes('qr_code')) {
          nativeDetector = new window.BarcodeDetector({
            formats: formats.filter((f) => ['qr_code', 'code_128', 'code_39'].includes(f))
          });
        }
      } catch {
        nativeDetector = null;
      }
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }

    const handleDetectedValue = (rawValue) => {
      const cleaned = (rawValue || '').trim();
      if (!cleaned || isVerifyingRef.current) return;
      const now = Date.now();
      if (cleaned !== lastScanRef.current.code || now - lastScanRef.current.at > 3500) {
        lastScanRef.current = { code: cleaned, at: now };
        handleVerifyPass(cleaned);
      }
    };

    let frameCounter = 0;
    const decodeWithJsQr = (video) => {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return null;

      // Keep frame at <=640px wide and use single-polarity scan on most frames for fast mobile/desktop decoding
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(vw, vh));
      const width = Math.max(1, Math.round(vw * scale));
      const height = Math.max(1, Math.round(vh * scale));

      const canvas = canvasRef.current;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;

      ctx.drawImage(video, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      frameCounter = (frameCounter + 1) % 4;
      const result = jsQR(imageData.data, width, height, {
        inversionAttempts: frameCounter === 0 ? 'attemptBoth' : 'dontInvert'
      });
      return result?.data || null;
    };

    let frameBusy = false;
    scanIntervalRef.current = setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
      if (frameBusy || isVerifyingRef.current) return;

      frameBusy = true;
      try {
        let detected = null;

        if (nativeDetector) {
          try {
            const barcodes = await nativeDetector.detect(video);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              detected = barcodes[0].rawValue;
            }
          } catch {
            nativeDetector = null; // Fall back purely to jsQR if native detector fails
          }
        }

        if (!detected) {
          detected = decodeWithJsQr(video);
        }

        if (detected) {
          handleDetectedValue(detected);
        }
      } catch {
        // Frame analysis skipped
      } finally {
        frameBusy = false;
      }
    }, 150);
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Verify pass by Ticket ID / QR Payload (Gate Entry OR Food/Meal Pass)
  const handleVerifyPass = async (queryCode) => {
    const code = (queryCode || manualInput).trim();
    if (!code || isVerifyingRef.current) return;

    const { eventId: cfgEventId, purpose: cfgPurpose, slotId: cfgSlotId } = scanConfigRef.current;

    if (cfgPurpose === 'meal' && !cfgSlotId) {
      setVerificationResult({
        success: false,
        purpose: 'meal',
        ticketId: extractTicketLabel(code),
        message: 'Select a food slot before scanning a meal pass.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      return;
    }

    isVerifyingRef.current = true;
    setIsVerifying(true);
    setVerificationResult(null);

    try {
      if (cfgPurpose === 'meal') {
        const res = await claimMealPassApi(cfgEventId, code, cfgSlotId);
        const mealData = res?.data || {};
        const resultObj = {
          success: true,
          purpose: 'meal',
          ticketId: extractTicketLabel(code, mealData),
          teamName: mealData.teamName || 'Registered Team',
          leadName: mealData.leaderName || 'Verified Participant',
          collegeId: '',
          department: 'MEAL PASS',
          membersCount: mealData.memberCount || 1,
          slotId: mealData.slotId || cfgSlotId,
          slotName: mealData.slotName || cfgSlotId,
          alreadyCheckedIn: Boolean(mealData.alreadyClaimed),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setVerificationResult(resultObj);
        addToRecent(resultObj);
        setSlotStats((prev) =>
          prev && prev.slotId === cfgSlotId
            ? { ...prev, claimedCount: (prev.claimedCount || 0) + 1 }
            : prev
        );
        if (onCheckInSuccess) onCheckInSuccess(resultObj);
      } else {
        const res = await verifyQrCheckInApi(cfgEventId, code);
        if (res?.data || res?.team) {
          const teamData = res.data?.team || res.data || res.team;
          const resultObj = {
            success: true,
            purpose: 'gate',
            ticketId: extractTicketLabel(code, teamData),
            teamName: teamData.teamname || teamData.teamName || 'Registered Team',
            leadName:
              teamData.leaderName ||
              teamData.leadname ||
              teamData.leadName ||
              'Verified Participant',
            collegeId:
              teamData.collegeid ||
              teamData.collegeId ||
              teamData.leaderPhone ||
              '',
            department: teamData.department || 'CAMPUS',
            membersCount: teamData.members?.length || 1,
            alreadyCheckedIn: res?.data?.alreadyCheckedIn || false,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };

          setVerificationResult(resultObj);
          addToRecent(resultObj);
          if (onCheckInSuccess) onCheckInSuccess(resultObj);
        } else {
          setVerificationResult({
            success: false,
            purpose: 'gate',
            ticketId: extractTicketLabel(code),
            message: 'No registered team found with this QR pass.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
        }
      }
    } catch (err) {
      const alreadyClaimed = Boolean(err?.data?.data?.alreadyClaimed || err?.data?.alreadyClaimed);
      setVerificationResult({
        success: false,
        purpose: cfgPurpose,
        alreadyClaimed,
        ticketId: extractTicketLabel(code),
        message: err.message || 'Invalid or unregistered ticket QR pass.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      isVerifyingRef.current = false;
      setIsVerifying(false);
    }
  };

  const handleToggleCurrentSlot = async () => {
    if (!activeEventId || !selectedSlotId || togglingSlot) return;
    setTogglingSlot(true);
    try {
      const res = await toggleMealSlotApi(activeEventId, selectedSlotId);
      const nextActive = res?.data?.isActive;
      setSlotStats((prev) => (prev ? { ...prev, isActive: nextActive } : prev));
    } catch {
      // Ignore toggle error if user lacks permission
    } finally {
      setTogglingSlot(false);
    }
  };

  const addToRecent = (entry) => {
    setRecentCheckIns((prev) => [entry, ...prev.filter((p) => p.ticketId !== entry.ticketId)].slice(0, 5));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-scale-up">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-orange-500/20">
              <QrCode className="w-5 h-5 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {scanPurpose === 'meal' ? 'Food & Meal Pass Scanner' : 'Gate Scanner & Pass Verification'}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200 hidden sm:inline-block">
                  Live Scanner
                </span>
                {activeEventId && (
                  <button
                    type="button"
                    onClick={() => refreshRedisCache(activeEventId)}
                    disabled={redisCacheInfo.loading}
                    title="Re-sync confirmed teams & meal claims into Redis cache"
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border hidden sm:inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      redisCacheInfo.ready
                        ? 'bg-orange-50 text-[#EA580C] border-orange-200 hover:bg-orange-100'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    <RefreshCw className={`w-2.5 h-2.5 ${redisCacheInfo.loading ? 'animate-spin' : ''}`} />
                    <span>
                      {redisCacheInfo.loading
                        ? 'Syncing Redis...'
                        : redisCacheInfo.ready
                          ? `Redis Ready (${redisCacheInfo.totalConfirmed})`
                          : 'Sync Redis'}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {activeEventTitle} • {scanPurpose === 'meal' ? 'Meal Counter' : 'Gate Station'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            title="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Station Mode & Event Selector Bar */}
        {(events.length > 1 || hasFoodSlots) && (
          <div className="px-5 py-2.5 border-b border-slate-200 bg-orange-50/40 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setScanPurpose('gate');
                  setVerificationResult(null);
                  lastScanRef.current = { code: '', at: 0 };
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  scanPurpose === 'gate'
                    ? 'bg-[#FF6B00] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Gate Entry</span>
              </button>

              {hasFoodSlots && (
                <button
                  type="button"
                  disabled={!resolvedMealEnabled}
                  onClick={() => {
                    setScanPurpose('meal');
                    setVerificationResult(null);
                    lastScanRef.current = { code: '', at: 0 };
                  }}
                  title={
                    resolvedMealEnabled
                      ? 'Scan student QR badges for meal counters'
                      : 'Meal distribution is disabled for this event'
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                    scanPurpose === 'meal'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Food / Meal Pass</span>
                </button>
              )}
            </div>

            {events.length > 1 && (
              <select
                value={activeEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setVerificationResult(null);
                  lastScanRef.current = { code: '', at: 0 };
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs bg-white border border-slate-200 text-slate-800 font-semibold max-w-[220px] truncate cursor-pointer focus:outline-none focus:border-[#FF6B00]"
              >
                {events.map((ev) => (
                  <option key={ev._id || ev.id} value={ev._id || ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Meal Slot Picker when Food/Meal Pass mode is selected */}
        {scanPurpose === 'meal' && hasFoodSlots && (
          <div className="px-5 py-2.5 border-b border-emerald-200 bg-emerald-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider font-mono">
                Meal Slot:
              </span>
              <select
                value={selectedSlotId}
                onChange={(e) => {
                  setSelectedSlotId(e.target.value);
                  setVerificationResult(null);
                  lastScanRef.current = { code: '', at: 0 };
                }}
                className="px-2.5 py-1 rounded-lg text-xs bg-white border border-emerald-300 text-slate-900 font-semibold cursor-pointer focus:outline-none focus:border-emerald-600"
              >
                {resolvedFoodSlots.map((slot) => (
                  <option key={slot.slotId} value={slot.slotId}>
                    {slot.name}
                    {slot.startTime ? ` (${slot.startTime}${slot.endTime ? ` - ${slot.endTime}` : ''})` : ''}
                    {slot.isActive === false ? ' [Paused]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              {slotStats && (
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-bold">
                  Claimed: {slotStats.claimedCount ?? 0}
                </span>
              )}
              <button
                type="button"
                disabled={togglingSlot}
                onClick={handleToggleCurrentSlot}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  slotStats?.isActive === false
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {slotStats?.isActive === false ? 'Resume Slot' : 'Pause Slot'}
              </button>
            </div>
          </div>
        )}

        {/* Tab Switcher: Camera Scanner vs Manual Input */}
        <div className="flex items-center border-b border-slate-200 bg-white px-5 gap-3">
          <button
            type="button"
            onClick={() => setScanMode('camera')}
            className={`flex items-center gap-2 py-3 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              scanMode === 'camera'
                ? 'border-[#FF6B00] text-[#FF6B00]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Camera Optical Scanner</span>
          </button>

          <button
            type="button"
            onClick={() => setScanMode('manual')}
            className={`flex items-center gap-2 py-3 border-b-2 text-xs font-bold transition-all cursor-pointer ${
              scanMode === 'manual'
                ? 'border-[#FF6B00] text-[#FF6B00]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Manual Pass & USN Search</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
          
          {/* CAMERA SCANNER VIEW */}
          {scanMode === 'camera' && (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border-2 border-slate-800 shadow-inner flex flex-col items-center justify-center min-h-[260px] sm:min-h-[320px]">
                {/* Keep video element mounted so videoRef.current exists when getUserMedia resolves */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={cameraActive ? 'w-full h-full object-cover max-h-[340px]' : 'hidden'}
                />

                {cameraActive ? (
                  <>
                    {/* Reticle Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-52 h-52 sm:w-60 sm:h-60 border-2 border-orange-500/80 rounded-2xl relative shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]">
                        {/* 4 Corner Accents */}
                        <div className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-[#FF6B00] rounded-tl-md"></div>
                        <div className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-[#FF6B00] rounded-tr-md"></div>
                        <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-[#FF6B00] rounded-bl-md"></div>
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-[#FF6B00] rounded-br-md"></div>
                        
                        {/* Laser Scan Line Animation */}
                        <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-[#FF6B00] to-transparent shadow-[0_0_8px_#FF6B00] animate-bounce"></div>
                      </div>
                    </div>

                    {/* Camera Status & Control Overlay */}
                    <div className="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700 text-[11px] font-mono text-white backdrop-blur-md">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isVerifying ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'
                        }`}
                      />
                      <span>{isVerifying ? 'Verifying Pass...' : 'Scanning for QR...'}</span>
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleCameraFacing}
                        className="p-2 rounded-xl bg-slate-900/80 text-white hover:bg-slate-900 border border-slate-700 text-xs backdrop-blur-md cursor-pointer transition-colors"
                        title="Flip Camera (Front/Rear)"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-8 text-center space-y-3 text-slate-300">
                    <Camera className="w-12 h-12 mx-auto text-slate-600" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-200">Camera Feed Inactive</h4>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                        {cameraError || 'Click below to start your device camera for real-time ticket scanning.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Start Optical Camera</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* MANUAL PASS / USN ENTRY VIEW */}
          {scanMode === 'manual' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  Enter Ticket Barcode ID or Student USN
                </label>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleVerifyPass();
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="e.g. EVH-2026-HCK-0104 or 4JN24AI051"
                      className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isVerifying || !manualInput.trim()}
                    className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isVerifying ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Verify Pass</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* VERIFICATION RESULT CARD */}
          {verificationResult && (
            <div
              className={`p-4 sm:p-5 rounded-2xl border transition-all animate-scale-up ${
                verificationResult.success
                  ? verificationResult.alreadyCheckedIn
                    ? 'bg-amber-50/80 border-amber-300'
                    : 'bg-emerald-50/90 border-emerald-300'
                  : 'bg-red-50/80 border-red-300'
              }`}
            >
              {verificationResult.success ? (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          verificationResult.alreadyCheckedIn
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {verificationResult.teamName}
                          </h3>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                              verificationResult.alreadyCheckedIn
                                ? 'bg-amber-200 text-amber-900'
                                : 'bg-emerald-200 text-emerald-900'
                            }`}
                          >
                            {verificationResult.purpose === 'meal'
                              ? 'Meal Token Verified ✓'
                              : verificationResult.alreadyCheckedIn
                                ? 'Duplicate Entry Notice'
                                : 'Checked In ✓'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-mono mt-0.5">
                          Pass ID: {verificationResult.ticketId} • Lead: {verificationResult.leadName}
                          {verificationResult.collegeId ? ` (${verificationResult.collegeId})` : ''}
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] font-mono text-slate-500 flex-shrink-0">
                      {verificationResult.timestamp}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 border-t border-slate-200/60 font-mono">
                    <div className="p-2 rounded-lg bg-white/80 border border-slate-200/80">
                      <span className="text-[10px] text-slate-500 uppercase block">
                        {verificationResult.purpose === 'meal' ? 'Plates / Count' : 'Roster'}
                      </span>
                      <strong className="text-slate-800">
                        {verificationResult.membersCount}{' '}
                        {verificationResult.purpose === 'meal' ? 'Servings' : 'Members'}
                      </strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white/80 border border-slate-200/80">
                      <span className="text-[10px] text-slate-500 uppercase block">
                        {verificationResult.purpose === 'meal' ? 'Meal Slot' : 'Dept'}
                      </span>
                      <strong className="text-slate-800 truncate block">
                        {verificationResult.purpose === 'meal'
                          ? verificationResult.slotName || 'Meal'
                          : verificationResult.department || 'CAMPUS'}
                      </strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white/80 border border-slate-200/80">
                      <span className="text-[10px] text-slate-500 uppercase block">Payment</span>
                      <strong className="text-emerald-700">Confirmed ✓</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white/80 border border-slate-200/80">
                      <span className="text-[10px] text-slate-500 uppercase block">
                        {verificationResult.purpose === 'meal' ? 'Counter' : 'Gate Access'}
                      </span>
                      <strong className="text-slate-800">
                        {verificationResult.purpose === 'meal' ? 'Food Verified' : 'Gate Verified'}
                      </strong>
                    </div>
                  </div>

                  {verificationResult.alreadyCheckedIn && (
                    <div className="p-2.5 rounded-xl bg-amber-100/70 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
                      <span>
                        This pass was already verified earlier today. Verify student ID card to prevent double entry.
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-3 text-xs text-red-800">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-bold">Pass Verification Failed</h4>
                    <p className="text-red-700">{verificationResult.message}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RECENT CHECK-INS AUDIT STREAM */}
          {recentCheckIns.length > 0 && (
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Recent Check-Ins ({recentCheckIns.length})</span>
                <span className="font-mono text-emerald-600 font-semibold text-[11px]">Synced</span>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {recentCheckIns.map((ci, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 truncate">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span className="font-semibold text-slate-800 truncate">{ci.teamName}</span>
                      <span className="text-slate-400 font-mono text-[10.5px]">({ci.ticketId})</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">{ci.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Cryptographic UTR & Gate Security Active</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer"
          >
            Close Scanner
          </button>
        </div>

      </div>
    </div>
  );
}
