import React, { useState } from 'react';
import { CheckCircle2, XCircle, ExternalLink, Receipt, ShieldCheck } from 'lucide-react';
import { verifyTeamPaymentApi, verifyFinalPaymentApi } from '../../api/teams';
import { getSafeHttpUrl } from '../../utils/safeUrl';

export default function TeamPaymentVerificationControls({
  team,
  onTeamUpdated,
  onNotify,
  compact = false,
}) {
  const [busyStage, setBusyStage] = useState('');
  const teamId = team?._id || team?.id;
  if (!teamId) return null;

  const initialPayStatus = team.paymentStatus || 'not_required';
  const initialAmount = Number(team.amountPaid || team.eventId?.registrationFee || 0);
  const initialShotUrl = getSafeHttpUrl(team.paymentScreenshot?.url || '');
  const hasInitialPayment =
    initialAmount > 0 || initialPayStatus === 'pending' || Boolean(team.transactionId) || Boolean(initialShotUrl);

  const finalPayStatus = team.finalPayment?.status || 'not_required';
  const finalAmount = Number(team.finalPayment?.amount || 0);
  const finalShotUrl = getSafeHttpUrl(team.finalPayment?.paymentScreenshot?.url || '');
  const hasFinalPayment =
    team.submissionStatus === 'shortlisted' &&
    (finalAmount > 0 || Boolean(team.finalPayment?.transactionId) || Boolean(finalShotUrl));

  if (!hasInitialPayment && !hasFinalPayment) return null;

  const handleVerifyInitial = async (status) => {
    setBusyStage(`initial-${status}`);
    try {
      const res = await verifyTeamPaymentApi(teamId, { status });
      const updated = res?.data;
      if (updated) onTeamUpdated?.(updated);
      onNotify?.(`Registration payment ${status} for ${team.teamName || team.name || 'team'}.`);
    } catch (err) {
      onNotify?.(err?.message || 'Failed to update registration payment status.');
    } finally {
      setBusyStage('');
    }
  };

  const handleVerifyFinal = async (status) => {
    setBusyStage(`final-${status}`);
    try {
      const res = await verifyFinalPaymentApi(teamId, { status });
      const updated = res?.data;
      if (updated) onTeamUpdated?.(updated);
      onNotify?.(`Final participation fee ${status} for ${team.teamName || team.name || 'team'}.`);
    } catch (err) {
      onNotify?.(err?.message || 'Failed to update final payment status.');
    } finally {
      setBusyStage('');
    }
  };

  return (
    <div className={`space-y-2 ${compact ? 'pt-2 border-t border-slate-100' : ''}`}>
      {hasInitialPayment && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Receipt className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
              <span className="font-bold text-slate-900">
                Initial Payment {initialAmount > 0 ? `(₹${initialAmount})` : ''}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold uppercase ${
                  initialPayStatus === 'verified'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : initialPayStatus === 'rejected'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {initialPayStatus}
              </span>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-[11px] font-mono text-slate-600">
              {team.transactionId && <span>UTR: {team.transactionId}</span>}
              {initialShotUrl && (
                <a
                  href={initialShotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FF6B00] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>View Screenshot</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {initialPayStatus === 'pending' && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyInitial('verified')}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{busyStage === 'initial-verified' ? 'Verifying...' : 'Verify Payment'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyInitial('rejected')}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 disabled:opacity-50 text-red-600 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
            </div>
          )}
        </div>
      )}

      {hasFinalPayment && (
        <div className="p-3 rounded-xl bg-orange-50/50 border border-orange-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
              <span className="font-bold text-slate-900">
                Final / PPT Selection Fee {finalAmount > 0 ? `(₹${finalAmount})` : ''}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold uppercase ${
                  finalPayStatus === 'verified'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : finalPayStatus === 'rejected'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {finalPayStatus}
              </span>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-[11px] font-mono text-slate-600">
              {team.finalPayment?.transactionId ? (
                <span>UTR: {team.finalPayment.transactionId}</span>
              ) : (
                <span className="text-slate-400">Awaiting student proof</span>
              )}
              {finalShotUrl && (
                <a
                  href={finalShotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FF6B00] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>View Screenshot</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {finalPayStatus === 'pending' && Boolean(team.finalPayment?.transactionId || finalShotUrl) && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyFinal('verified')}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{busyStage === 'final-verified' ? 'Verifying...' : 'Verify Final Fee'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyFinal('rejected')}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 disabled:opacity-50 text-red-600 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
