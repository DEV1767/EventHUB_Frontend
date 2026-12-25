import React from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, IdCard, X } from 'lucide-react';
import { getSafeHttpUrl } from '../../utils/safeUrl';

export default function IdCardPreviewModal({ card, onClose }) {
  const safeUrl = getSafeHttpUrl(card?.url || '');
  if (!card || !safeUrl) return null;

  const isPdf = /\.pdf(\?|#|$)/i.test(safeUrl) || /\/raw\/upload\//i.test(safeUrl);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF6B00] border border-orange-200 flex items-center justify-center flex-shrink-0">
              <IdCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {card.name || 'Student'} — College ID Card
              </h3>
              <p className="text-[11px] font-mono text-slate-500 truncate">
                {[card.role, card.usn, card.teamName].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-orange-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <span>Open</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ID card preview"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-100/80 flex items-center justify-center overflow-auto">
          {isPdf ? (
            <iframe
              src={safeUrl}
              title="Student ID Card PDF"
              className="w-full h-[65vh] rounded-xl border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={safeUrl}
              alt={`${card.name || 'Student'} ID Card`}
              className="max-w-full max-h-[68vh] object-contain rounded-xl border border-slate-200 bg-white shadow-sm"
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
