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

  const statusPillClass = (status) =>
    status === 'verified'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'rejected'
        ? 'bg-red-50 text-red-700 border-red-200'
        : 'bg-amber-50 text-amber-700 border-amber-200';

  const bothVisible = hasInitialPayment && hasFinalPayment;

  return (
    <div
      className={`grid grid-cols-1 ${bothVisible ? 'md:grid-cols-2' : ''} gap-2 ${
        compact ? 'pt-2.5 border-t border-slate-100' : ''
      }`}
    >
      {hasInitialPayment && (
        <div className="px-3 py-2.5 rounded-xl bg-slate-50/90 border border-slate-200 flex flex-col justify-between gap-2 text-xs min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Receipt className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
              <span className="font-bold text-slate-800 truncate">
                Initial Fee{initialAmount > 0 ? ` · ₹${initialAmount}` : ''}
              </span>
            </div>
            <span
              className={`text-[9.5px] font-mono px-2 py-0.5 rounded-full border font-bold uppercase flex-shrink-0 ${statusPillClass(
                initialPayStatus
              )}`}
            >
              {initialPayStatus}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-600">
            <span className="min-w-0 truncate">
              {team.transactionId ? `UTR: ${team.transactionId}` : 'No UTR'}
            </span>
            {initialShotUrl && (
              <a
                href={initialShotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#FF6B00] font-sans font-semibold hover:underline inline-flex items-center gap-1 flex-shrink-0 whitespace-nowrap"
              >
                <span>Proof</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {initialPayStatus === 'pending' && (
            <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-200/70">
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyInitial('verified')}
                className="flex-1 sm:flex-none justify-center px-2.5 py-1.5 sm:py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>{busyStage === 'initial-verified' ? 'Verifying...' : 'Verify'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyInitial('rejected')}
                className="flex-1 sm:flex-none justify-center px-2.5 py-1.5 sm:py-1 rounded-lg bg-white hover:bg-red-50 disabled:opacity-50 text-red-600 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3 h-3" />
                <span>Reject</span>
              </button>
            </div>
          )}
        </div>
      )}

      {hasFinalPayment && (
        <div className="px-3 py-2.5 rounded-xl bg-orange-50/40 border border-orange-200/80 flex flex-col justify-between gap-2 text-xs min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
              <span className="font-bold text-slate-800 truncate">
                Final Fee{finalAmount > 0 ? ` · ₹${finalAmount}` : ''}
              </span>
            </div>
            <span
              className={`text-[9.5px] font-mono px-2 py-0.5 rounded-full border font-bold uppercase flex-shrink-0 ${statusPillClass(
                finalPayStatus
              )}`}
            >
              {finalPayStatus}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-600">
            <span className="min-w-0 truncate">
              {team.finalPayment?.transactionId
                ? `UTR: ${team.finalPayment.transactionId}`
                : 'Awaiting proof'}
            </span>
            {finalShotUrl && (
              <a
                href={finalShotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#FF6B00] font-sans font-semibold hover:underline inline-flex items-center gap-1 flex-shrink-0 whitespace-nowrap"
              >
                <span>Proof</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {finalPayStatus === 'pending' && Boolean(team.finalPayment?.transactionId || finalShotUrl) && (
            <div className="flex items-center gap-1.5 pt-1.5 border-t border-orange-200/70">
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyFinal('verified')}
                className="flex-1 sm:flex-none justify-center px-2.5 py-1.5 sm:py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>{busyStage === 'final-verified' ? 'Verifying...' : 'Verify'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(busyStage)}
                onClick={() => handleVerifyFinal('rejected')}
                className="flex-1 sm:flex-none justify-center px-2.5 py-1.5 sm:py-1 rounded-lg bg-white hover:bg-red-50 disabled:opacity-50 text-red-600 border border-red-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3 h-3" />
                <span>Reject</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
