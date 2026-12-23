import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  QrCode,
  Camera,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  Utensils,
  CheckSquare,
  Square,
  Upload,
  Zap,
  Users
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
  const [redisReady, setRedisReady] = useState(false);

  const [scanMode, setScanMode] = useState('camera'); // 'camera' | 'manual'
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'environment' | 'user'
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [mealChecklist, setMealChecklist] = useState(null);
  const [selectedMemberKeys, setSelectedMemberKeys] = useState([]);
  const [isSubmittingMeal, setIsSubmittingMeal] = useState(false);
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
  const fileInputRef = useRef(null);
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

  useEffect(() => {
    if (!isOpen) return;
    if (eventId && (!selectedEventId || events.length === 0)) {
      setSelectedEventId(eventId);
    } else if (!selectedEventId && events[0]) {
      setSelectedEventId(events[0]._id || events[0].id || '');
    }
    setScanPurpose(initialPurpose || 'gate');
    setVerificationResult(null);
    setMealChecklist(null);
    setSelectedMemberKeys([]);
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

  // Pre-warm confirmed team roster & meal claims into Redis when scanner opens
  useEffect(() => {
    if (!isOpen || !activeEventId) return;
    setRedisReady(false);
    preloadEventDataApi(activeEventId)
      .then((res) => {
        if (res?.data) setRedisReady(true);
      })
      .catch(() => {});
  }, [isOpen, activeEventId]);

  // Fetch live meal slot stats whenever Food/Meal scanner is active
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
        'Camera API requires HTTPS (or localhost). Use Manual ID search instead.'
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
      const videoTrack = stream.getVideoTracks?.()[0];
      const capabilities = videoTrack?.getCapabilities?.();
      setTorchSupported(Boolean(capabilities?.torch));
      setTorchOn(false);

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
          'Camera access blocked. Allow Camera permission in browser settings and retry.'
        );
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setCameraError(
          'Camera is currently used by another app or tab. Close it and retry.'
        );
      } else {
        setCameraError(
          'Webcam is unavailable. Use Manual ID entry to verify passes.'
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
    setTorchSupported(false);
    setTorchOn(false);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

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
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(60);
        }
        handleVerifyPass(cleaned);
      }
    };

    let frameCounter = 0;
    const decodeWithJsQr = (video) => {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return null;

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
            nativeDetector = null;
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

  const handleVerifyPass = async (queryCode) => {
    const code = (queryCode || manualInput).trim();
    if (!code || isVerifyingRef.current) return;

    const { eventId: cfgEventId, purpose: cfgPurpose, slotId: cfgSlotId } = scanConfigRef.current;

    if (cfgPurpose === 'meal' && !cfgSlotId) {
      setVerificationResult({
        success: false,
        purpose: 'meal',
        ticketId: extractTicketLabel(code),
        message: 'Select a meal slot first.',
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
        const roster = Array.isArray(mealData.members) ? mealData.members : [];
        const remainingKeys = roster.filter((m) => !m.claimed).map((m) => m.memberKey);

        setMealChecklist({
          rawQr: code,
          ticketId: mealData.registrationNumber || extractTicketLabel(code, mealData),
          teamName: mealData.teamName || 'Registered Team',
          slotId: mealData.slotId || cfgSlotId,
          slotName: mealData.slotName || cfgSlotId,
          members: roster,
          allClaimed: remainingKeys.length === 0,
          message: res?.message || '',
        });
        // Auto-tick if solo participant so confirmation takes 1 tap; multi-member starts empty for explicit ticking
        setSelectedMemberKeys(remainingKeys.length === 1 && roster.length === 1 ? remainingKeys : []);
      } else {
        setMealChecklist(null);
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
            members: Array.isArray(teamData.members) ? teamData.members : [],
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
      setMealChecklist(null);
      setVerificationResult({
        success: false,
        purpose: cfgPurpose,
        ticketId: extractTicketLabel(code),
        message: err.message || 'Invalid or unregistered ticket QR pass.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      isVerifyingRef.current = false;
      setIsVerifying(false);
    }
  };

  const toggleMemberTick = (memberKey) => {
    setSelectedMemberKeys((prev) =>
      prev.includes(memberKey) ? prev.filter((k) => k !== memberKey) : [...prev, memberKey]
    );
  };

  const handleConfirmMealServe = async () => {
    if (!mealChecklist || selectedMemberKeys.length === 0 || isSubmittingMeal) return;
    setIsSubmittingMeal(true);
    try {
      const res = await claimMealPassApi(
        activeEventId,
        mealChecklist.rawQr || mealChecklist.ticketId,
        mealChecklist.slotId,
        selectedMemberKeys
      );
      const data = res?.data || {};
      const updatedRoster = Array.isArray(data.members) ? data.members : mealChecklist.members;
      const servedCount = data.servedNowCount || selectedMemberKeys.length;

      setMealChecklist((prev) =>
        prev
          ? {
              ...prev,
              members: updatedRoster,
              allClaimed: updatedRoster.every((m) => m.claimed),
              justServed: servedCount,
            }
          : null
      );
      setSelectedMemberKeys([]);
      setSlotStats((prev) =>
        prev && prev.slotId === mealChecklist.slotId
          ? { ...prev, claimedCount: (prev.claimedCount || 0) + servedCount }
          : prev
      );

      const entry = {
        success: true,
        purpose: 'meal',
        ticketId: mealChecklist.ticketId,
        teamName: mealChecklist.teamName,
        slotName: mealChecklist.slotName,
        membersCount: servedCount,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      addToRecent(entry);
      lastScanRef.current = { code: '', at: 0 };
      if (onCheckInSuccess) onCheckInSuccess(entry);
    } catch (err) {
      setVerificationResult({
        success: false,
        purpose: 'meal',
        ticketId: mealChecklist.ticketId,
        message: err.message || 'Failed to mark food served.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setIsSubmittingMeal(false);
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
      // Ignore toggle errors for view-only users
    } finally {
      setTogglingSlot(false);
    }
  };

  const addToRecent = (entry) => {
    setRecentCheckIns((prev) =>
      [entry, ...prev.filter((p) => `${p.purpose}:${p.ticketId}` !== `${entry.purpose}:${entry.ticketId}`)].slice(0, 5)
    );
  };

  if (!isOpen) return null;

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track?.applyConstraints) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleQrImageUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, canvas.width, canvas.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded?.data) {
          handleVerifyPass(decoded.data);
        } else {
          setVerificationResult({
            success: false,
            purpose: scanConfigRef.current.purpose,
            ticketId: '',
            message: 'No readable QR code found in the selected image.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const resetForScan = () => {
    setVerificationResult(null);
    setMealChecklist(null);
    setSelectedMemberKeys([]);
    lastScanRef.current = { code: '', at: 0 };
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="relative w-full max-w-xl bg-white rounded-t-3xl rounded-b-none sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[92vh]">
        {/* Clean Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center flex-shrink-0">
              {scanPurpose === 'meal' ? <Utensils className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {scanPurpose === 'meal' ? 'Food Pass Scanner' : 'Gate QR Scanner'}
              </h2>
              <p className="text-xs text-slate-500 truncate">{activeEventTitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Single Clean Controls Bar */}
        <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {hasFoodSlots && (
              <div className="inline-flex bg-white p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setScanPurpose('gate');
                    resetForScan();
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    scanPurpose === 'gate' ? 'bg-[#FF6B00] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Gate Check-In
                </button>
                <button
                  type="button"
                  disabled={!resolvedMealEnabled}
                  onClick={() => {
                    setScanPurpose('meal');
                    resetForScan();
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                    scanPurpose === 'meal' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Food / Meal
                </button>
              </div>
            )}

            {events.length > 1 && (
              <select
                value={activeEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  resetForScan();
                }}
                className="px-2.5 py-1 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 font-medium max-w-[180px] truncate cursor-pointer"
              >
                {events.map((ev) => (
                  <option key={ev._id || ev.id} value={ev._id || ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            )}

            {scanPurpose === 'meal' && hasFoodSlots && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedSlotId}
                  onChange={(e) => {
                    setSelectedSlotId(e.target.value);
                    resetForScan();
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs bg-white border border-emerald-300 text-slate-800 font-semibold cursor-pointer"
                >
                  {resolvedFoodSlots.map((slot) => (
                    <option key={slot.slotId} value={slot.slotId}>
                      {slot.name}
                    </option>
                  ))}
                </select>
                {slotStats && (
                  <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {slotStats.claimedCount ?? 0} served
                  </span>
                )}
                <button
                  type="button"
                  disabled={togglingSlot}
                  onClick={handleToggleCurrentSlot}
                  className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {slotStats?.isActive === false ? 'Resume' : 'Pause'}
                </button>
              </div>
            )}
          </div>

          <div className="inline-flex bg-white p-0.5 rounded-lg border border-slate-200 ml-auto">
            <button
              type="button"
              onClick={() => setScanMode('camera')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                scanMode === 'camera' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Camera</span>
            </button>
            <button
              type="button"
              onClick={() => setScanMode('manual')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                scanMode === 'manual' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Manual</span>
            </button>
          </div>
        </div>

        {/* Hidden QR Image Upload Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleQrImageUpload}
          className="hidden"
        />

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5">
          {scanMode === 'camera' ? (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center min-h-[240px]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={cameraActive ? 'w-full h-full object-cover max-h-[300px]' : 'hidden'}
              />

              {cameraActive ? (
                <>
                  {/* Clean corner-bracket scan target */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 relative rounded-2xl shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
                      <span className="absolute top-0 left-0 w-6 h-6 border-t-[3px] border-l-[3px] border-[#FF6B00] rounded-tl-xl" />
                      <span className="absolute top-0 right-0 w-6 h-6 border-t-[3px] border-r-[3px] border-[#FF6B00] rounded-tr-xl" />
                      <span className="absolute bottom-0 left-0 w-6 h-6 border-b-[3px] border-l-[3px] border-[#FF6B00] rounded-bl-xl" />
                      <span className="absolute bottom-0 right-0 w-6 h-6 border-b-[3px] border-r-[3px] border-[#FF6B00] rounded-br-xl" />
                    </div>
                  </div>
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 text-[11px] font-medium text-white backdrop-blur-xs">
                    <span className={`w-2 h-2 rounded-full ${isVerifying ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
                    <span>{isVerifying ? 'Verifying pass...' : 'Point at QR pass'}</span>
                  </div>
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    {torchSupported && (
                      <button
                        type="button"
                        onClick={handleToggleTorch}
                        className={`p-2 rounded-lg backdrop-blur-xs cursor-pointer transition-colors ${
                          torchOn ? 'bg-[#FF6B00] text-white' : 'bg-slate-900/80 text-white hover:bg-slate-900'
                        }`}
                        title="Toggle Flashlight"
                      >
                        <Zap className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 rounded-lg bg-slate-900/80 text-white hover:bg-slate-900 backdrop-blur-xs cursor-pointer"
                      title="Upload QR Image"
                    >
                      <Upload className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFacingMode((p) => (p === 'environment' ? 'user' : 'environment'))}
                      className="p-2 rounded-lg bg-slate-900/80 text-white hover:bg-slate-900 backdrop-blur-xs cursor-pointer"
                      title="Switch Camera"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center space-y-3 text-slate-300">
                  <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto">
                    <Camera className="w-5 h-5 text-slate-400" />
                  </div>
                  <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                    {cameraError || 'Camera paused. Start camera, upload a QR image, or enter ID manually.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold cursor-pointer"
                    >
                      Retry Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanMode('manual')}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Manual ID
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleVerifyPass();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Enter Pass ID (e.g. REG-188928-9596)"
                className="flex-1 px-3 py-2 rounded-lg text-xs bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-[#FF6B00]"
              />
              <button
                type="submit"
                disabled={isVerifying || !manualInput.trim()}
                className="px-4 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isVerifying && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Verify</span>
              </button>
            </form>
          )}

          {/* PER-MEMBER FOOD TICK CHECKLIST */}
          {scanPurpose === 'meal' && mealChecklist && (
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{mealChecklist.teamName}</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {mealChecklist.ticketId} • {mealChecklist.slotName} (
                    {mealChecklist.members.filter((m) => m.claimed).length}/{mealChecklist.members.length} served)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetForScan}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear
                </button>
              </div>

              {mealChecklist.justServed > 0 && (
                <div className="px-3 py-2 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Marked food served for {mealChecklist.justServed} member(s)!</span>
                </div>
              )}

              <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200 overflow-hidden">
                {mealChecklist.members.map((m) => {
                  const isTicked = selectedMemberKeys.includes(m.memberKey);
                  return (
                    <button
                      key={m.memberKey}
                      type="button"
                      disabled={m.claimed}
                      onClick={() => toggleMemberTick(m.memberKey)}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        m.claimed
                          ? 'bg-slate-50/70 opacity-75 cursor-default'
                          : isTicked
                            ? 'bg-emerald-50/70 cursor-pointer'
                            : 'hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {m.claimed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        ) : isTicked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 flex-shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {m.name} {m.isLeader ? <span className="text-[10px] text-[#FF6B00] font-mono">(Lead)</span> : null}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {[m.department, m.collegeId || m.email].filter(Boolean).join(' • ')}
                          </p>
                        </div>
                      </div>

                      {m.claimed ? (
                        <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold flex-shrink-0">
                          Taken ✓
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-mono text-slate-500 flex-shrink-0">
                          {isTicked ? 'Selected' : 'Tap to tick'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {!mealChecklist.allClaimed ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedMemberKeys(
                          mealChecklist.members.filter((m) => !m.claimed).map((m) => m.memberKey)
                        )
                      }
                      className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Select Remaining ({mealChecklist.members.filter((m) => !m.claimed).length})
                    </button>
                    <button
                      type="button"
                      disabled={selectedMemberKeys.length === 0 || isSubmittingMeal}
                      onClick={handleConfirmMealServe}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      {isSubmittingMeal && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                      <span>Mark Served ({selectedMemberKeys.length})</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs font-medium text-amber-800">
                    All members of this team have already taken {mealChecklist.slotName}.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* GATE ENTRY RESULT CARD */}
          {verificationResult && (
            <div
              className={`p-4 rounded-2xl border space-y-3 ${
                verificationResult.success
                  ? verificationResult.alreadyCheckedIn
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-emerald-50 border-emerald-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              {verificationResult.success ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <CheckCircle2
                        className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                          verificationResult.alreadyCheckedIn ? 'text-amber-600' : 'text-emerald-600'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-900">{verificationResult.teamName}</h3>
                          <span
                            className={`text-[10.5px] font-mono px-2 py-0.5 rounded-full font-semibold ${
                              verificationResult.alreadyCheckedIn
                                ? 'bg-amber-200 text-amber-900'
                                : 'bg-emerald-200 text-emerald-900'
                            }`}
                          >
                            {verificationResult.alreadyCheckedIn ? 'Already Checked In' : 'Checked In ✓'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {verificationResult.ticketId} • Lead: {verificationResult.leadName} •{' '}
                          {verificationResult.membersCount} Members
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={resetForScan}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 flex-shrink-0 cursor-pointer"
                    >
                      Scan Next
                    </button>
                  </div>

                  {Array.isArray(verificationResult.members) && verificationResult.members.length > 0 && (
                    <div className="bg-white/90 rounded-xl border border-slate-200/80 p-2.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wide">
                        <Users className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span>Team Roster ({verificationResult.members.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {verificationResult.members.map((m, idx) => (
                          <span
                            key={m._id || m.email || idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-medium"
                          >
                            {m.name || m.fullName || m.email || `Member ${idx + 1}`}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-start justify-between gap-2.5 text-xs text-red-800">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Verification Failed</p>
                      <p className="text-red-700 mt-0.5">{verificationResult.message}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetForScan}
                    className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-[11px] font-semibold text-red-700 hover:bg-red-100 flex-shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Recent Activity */}
          {recentCheckIns.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {recentCheckIns.map((ci, idx) => (
                <div key={idx} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">{ci.teamName}</span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {ci.purpose === 'meal' ? `${ci.slotName} (+${ci.membersCount})` : ci.ticketId}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 flex-shrink-0">{ci.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
