import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Link as LinkIcon,
  Send,
  Upload,
  AlertCircle,
  QrCode,
  Share2,
  Check,
} from 'lucide-react';
import { submitFinalPaymentApi, submitTeamPptDriveApi } from '../../api/teams';
import { prepareConstrainedImage } from '../../utils/imageCompressor';

const isGoogleDriveUrl = (raw) => {
  try {
    const parsed = new URL(String(raw || '').trim());
    const host = parsed.hostname.toLowerCase();
    const isDrive =
      host === 'drive.google.com' ||
      host === 'docs.google.com' ||
      host.endsWith('.drive.google.com') ||
      host.endsWith('.docs.google.com');
    return ['http:', 'https:'].includes(parsed.protocol) && isDrive;
  } catch {
    return false;
  }
};

export default function TeamPostRegistrationActions({
  team,
  eventMeta,
  onTeamUpdated,
  onNotify,
}) {
  const rawTeam = team?.rawTeam || team || {};
  const linkedEvent =
    typeof rawTeam.eventId === 'object' && rawTeam.eventId ? rawTeam.eventId : eventMeta || {};
  const subSettings = linkedEvent?.submissionSettings || {};
  const isPptRequired = Boolean(subSettings?.isRequired);
  const initialFee = Number(linkedEvent?.registrationFee ?? subSettings?.initialRegistrationFee ?? 0) || 0;
  const finalFee =
    Number(rawTeam?.finalPayment?.amount || 0) ||
    (isPptRequired ? Number(subSettings?.finalParticipationFee || 0) || 0 : 0);
  const paymentUpiId = String(linkedEvent?.paymentUpiId || '').trim();
  const paymentQrUrl = String(linkedEvent?.paymentQrCode?.url || '').trim();

  const teamId = rawTeam._id || rawTeam.id || team?.id;
  const regStatus = rawTeam.registrationStatus || 'pending';
  const payStatus = rawTeam.paymentStatus || 'not_required';
  const subStatus = rawTeam.submissionStatus || 'not_required';
  const finalPayStatus = rawTeam.finalPayment?.status || 'not_required';
  const existingDriveUrl = rawTeam.submissionDriveUrl || rawTeam.submissionDocument?.url || '';

  const [driveInput, setDriveInput] = useState(existingDriveUrl);
  const [submittingPpt, setSubmittingPpt] = useState(false);
  const [pptError, setPptError] = useState('');

  const [finalUtr, setFinalUtr] = useState('');
  const [finalScreenshot, setFinalScreenshot] = useState(null);
  const [submittingFinal, setSubmittingFinal] = useState(false);
  const [finalError, setFinalError] = useState('');
  const [qrShared, setQrShared] = useState(false);

  const handleShareFinalQr = async () => {
    if (!paymentQrUrl) return;
    const shareTitle = `${linkedEvent?.title || 'Event'} Final Fee Payment QR`;
    const shareText = `Scan QR to pay ₹${finalFee}${paymentUpiId ? ` (UPI: ${paymentUpiId})` : ''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: paymentQrUrl });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(paymentQrUrl);
        setQrShared(true);
        setTimeout(() => setQrShared(false), 2000);
      }
    } catch {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(paymentQrUrl).catch(() => {});
        setQrShared(true);
        setTimeout(() => setQrShared(false), 2000);
      }
    }
  };

  if (!teamId || regStatus === 'cancelled') return null;

  const isPaidInitialVerified = initialFee === 0 || payStatus === 'verified';
  const needsPptUpload =
    isPptRequired &&
    isPaidInitialVerified &&
    subStatus !== 'shortlisted' &&
    subStatus !== 'rejected';
  const waitingInitialPaymentForPpt = isPptRequired && initialFee > 0 && payStatus === 'pending';
  const needsFinalPayment =
    subStatus === 'shortlisted' &&
    finalFee > 0 &&
    finalPayStatus !== 'verified' &&
    !rawTeam.finalPayment?.transactionId;
  const finalPaymentPendingReview =
    subStatus === 'shortlisted' &&
    finalFee > 0 &&
    finalPayStatus === 'pending' &&
    Boolean(rawTeam.finalPayment?.transactionId);

  if (
    !waitingInitialPaymentForPpt &&
    !needsPptUpload &&
    !needsFinalPayment &&
    !finalPaymentPendingReview &&
    !(payStatus === 'pending' && initialFee > 0)
  ) {
    return null;
  }

  const handleSubmitDriveUrl = async (e) => {
    e.preventDefault();
    setPptError('');
    const clean = driveInput.trim();
    if (!isGoogleDriveUrl(clean)) {
      setPptError('Please paste a valid Google Drive or Docs URL (drive.google.com).');
      return;
    }
    setSubmittingPpt(true);
    try {
      const res = await submitTeamPptDriveApi(teamId, clean);
      const updated = res?.data;
      if (updated) onTeamUpdated?.(updated);
      onNotify?.('Google Drive PPT link submitted successfully!');
    } catch (err) {
      setPptError(err?.message || 'Failed to submit Google Drive link.');
    } finally {
      setSubmittingPpt(false);
    }
  };

  const handleSubmitFinalFee = async (e) => {
    e.preventDefault();
    setFinalError('');
    if (!/^\d{12}$/.test(finalUtr.trim())) {
      setFinalError('Enter a valid 12-digit UPI UTR / Transaction ID.');
      return;
    }
    if (!finalScreenshot) {
      setFinalError('Please upload your payment proof screenshot.');
      return;
    }
    setSubmittingFinal(true);
    try {
      const fd = new FormData();
      fd.append('transactionId', finalUtr.trim());
      fd.append('paymentScreenshot', finalScreenshot);
      const res = await submitFinalPaymentApi(teamId, fd);
      const updated = res?.data;
      if (updated) onTeamUpdated?.(updated);
      onNotify?.('Final participation fee proof submitted! Verification pending.');
    } catch (err) {
      setFinalError(err?.message || 'Failed to submit final fee payment.');
    } finally {
      setSubmittingFinal(false);
    }
  };

  return (
    <div className="space-y-2.5 pt-2 border-t border-slate-200/80">
      {payStatus === 'pending' && initialFee > 0 && (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
          <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Initial Payment Pending Verification (₹{initialFee}):</strong>{' '}
            {isPptRequired
              ? 'Google Drive PPT upload and entry QR will unlock after organizer/coordinator verifies your payment.'
              : 'Your official QR pass will unlock once organizer/coordinator verifies your payment.'}
          </div>
        </div>
      )}

      {needsPptUpload && (
        <form
          onSubmit={handleSubmitDriveUrl}
          className="p-3 rounded-xl bg-orange-50/60 border border-orange-200/90 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>
                {existingDriveUrl
                  ? 'Submitted PPT Link (Google Drive)'
                  : 'Payment Verified! Submit PPT Google Drive Link'}
              </span>
            </span>
            {subSettings?.demoDocument?.url && (
              <a
                href={subSettings.demoDocument.url}
                target="_blank"
                rel="noreferrer"
                className="text-[10.5px] font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>Demo Template</span>
              </a>
            )}
          </div>

          {pptError && (
            <p className="text-[10.5px] text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              <span>{pptError}</span>
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={driveInput}
              onChange={(e) => setDriveInput(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
            />
            <button
              type="submit"
              disabled={submittingPpt}
              className="px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer flex-shrink-0"
            >
              <Send className="w-3 h-3" />
              <span>{submittingPpt ? 'Saving...' : existingDriveUrl ? 'Update Link' : 'Submit PPT'}</span>
            </button>
          </div>
          {existingDriveUrl && (
            <a
              href={existingDriveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 hover:underline break-all"
            >
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
              <span>Open Submitted Drive Link</span>
            </a>
          )}
        </form>
      )}

      {needsFinalPayment && (
        <form
          onSubmit={handleSubmitFinalFee}
          className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Shortlisted! Pay Final Participation Fee (₹{finalFee})</span>
            </span>
            {paymentUpiId && (
              <span className="text-[10.5px] font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-emerald-200 select-all">
                UPI: {paymentUpiId}
              </span>
            )}
          </div>

          {paymentQrUrl && (
            <div className="p-2.5 rounded-lg bg-white border border-emerald-200 flex items-center gap-3">
              <img
                src={paymentQrUrl}
                alt="Scan QR for Final Fee"
                className="preserve-light-surface w-20 h-20 object-contain rounded border border-slate-200 p-1 bg-white flex-shrink-0"
              />
              <div className="text-[11px] text-slate-700 leading-snug space-y-1">
                <div className="font-bold text-emerald-900 flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Scan &amp; Pay ₹{finalFee}</span>
                </div>
                <p>Scan with any UPI app, then enter your 12-digit UTR &amp; screenshot below.</p>
                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                  <a
                    href={paymentQrUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#FF6B00] hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Full QR</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleShareFinalQr}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-700 hover:text-[#FF6B00] bg-emerald-50 hover:bg-emerald-100/80 px-2 py-0.5 rounded-md border border-emerald-200 transition-colors cursor-pointer"
                  >
                    {qrShared ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">QR Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3 h-3 text-emerald-600" />
                        <span>Share QR</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {finalError && (
            <p className="text-[10.5px] text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              <span>{finalError}</span>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={finalUtr}
              onChange={(e) => setFinalUtr(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="12-digit UTR number *"
              className="px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
            />
            <div className="flex items-center gap-2">
              <input
                type="file"
                id={`final-pay-shot-${teamId}`}
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    try {
                      const compressed = await prepareConstrainedImage(f, { maxKB: 250, maxWidth: 1080, maxHeight: 1080 });
                      setFinalScreenshot(compressed);
                      setFinalError('');
                    } catch (err) {
                      setFinalScreenshot(null);
                      setFinalError(err?.message || 'Screenshot must not exceed 250KB.');
                    }
                  }
                }}
              />
              <label
                htmlFor={`final-pay-shot-${teamId}`}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-orange-50 cursor-pointer flex items-center gap-1 truncate"
              >
                <Upload className="w-3 h-3 text-[#FF6B00] flex-shrink-0" />
                <span className="truncate">{finalScreenshot ? finalScreenshot.name : 'Proof Screenshot'}</span>
              </label>
              <button
                type="submit"
                disabled={submittingFinal}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer flex-shrink-0"
              >
                {submittingFinal ? 'Sending...' : 'Pay & Submit'}
              </button>
            </div>
          </div>
        </form>
      )}

      {finalPaymentPendingReview && (
        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-900 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
          <span>
            Final Fee Proof submitted (UTR: <strong className="font-mono">{rawTeam.finalPayment.transactionId}</strong>). Awaiting organizer/coordinator verification for QR pass.
          </span>
        </div>
      )}
    </div>
  );
}
