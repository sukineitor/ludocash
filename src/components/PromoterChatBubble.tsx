import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import promoterAvatarImg from '../assets/images/promoter_avatar_icon_1797248844504.jpg';
import { PromoterConfig } from '../types';
import { formatCreditsLabel } from '../utils/storage';

interface PromoterChatBubbleProps {
  open: boolean;
  onToggle: (open: boolean) => void;
  playerId: string;
  username: string;
  balanceCents: number;
  promoter: PromoterConfig;
  initialMode?: 'recarga' | 'retiro';
  onCopyText: (label: string, val: string) => void;
}

export const PromoterChatBubble: React.FC<PromoterChatBubbleProps> = ({
  open,
  onToggle,
  playerId,
  username,
  balanceCents,
  promoter,
  initialMode = 'recarga',
  onCopyText,
}) => {
  const [focusMode, setFocusMode] = useState<'recarga' | 'retiro'>(initialMode);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedYape, setCopiedYape] = useState(false);

  useEffect(() => {
    setFocusMode(initialMode);
  }, [initialMode, open]);

  const cleanPhone = promoter.promoterPhone.replace(/[^0-9]/g, '');
  const balanceFormatted = formatCreditsLabel(balanceCents);

  const waRecargaHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    `Hola ${promoter.promoterName}, soy ${username} (ID: ${playerId}). Te envío la captura de mi Yape para recargar Créditos en LUCK CASH.`
  )}`;

  const waRetiroHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    `Hola ${promoter.promoterName}, soy ${username} (ID: ${playerId}). Quiero retirar de mis Créditos (${balanceFormatted}) a mi número de Yape.`
  )}`;

  return (
    <>
      {/* Floating Promoter Character Avatar Trigger (no "Promotor" text badge) */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label="Pasos y ayuda del promotor"
          className="fixed bottom-16 right-3 z-30 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#ffd166] bg-gradient-to-b from-[#174f35] to-[#082417] p-0.5 shadow-[0_10px_28px_rgba(0,0,0,0.48)] transition-transform hover:scale-105 active:scale-95 lg:bottom-5 lg:right-5 cursor-pointer"
        >
          <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#0d3b27] text-[#ffd166]">
            <User className="h-6 w-6" />
            <img
              src={promoterAvatarImg}
              alt="Asistente Promotor"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </span>
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#082417] bg-[#22c55e] shadow"
          />
        </button>
      )}

      {/* White High-Contrast Promoter Chat Bubble Modal */}
      {open && (
        <div className="fixed bottom-16 right-3 z-50 flex max-h-[82vh] w-[calc(100vw-24px)] max-w-[360px] flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.45)] lg:bottom-5 lg:right-5">
          {/* Clean White Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#16a34a]/40 bg-[#16a34a] text-white shadow-sm">
                <MessageCircle className="h-4 w-4" />
                <img
                  src={promoterAvatarImg}
                  alt={promoter.promoterName}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-slate-900">
                  {promoter.promoterName}
                </div>
                <div className="truncate text-[11px] font-semibold text-emerald-700">
                  WhatsApp (capturas) · {promoter.promoterPhone}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label="Cerrar chat del promotor"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200/80 text-slate-700 transition hover:bg-slate-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Crisp White Body */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-white p-4 text-xs">
            {/* Promoter Bubble Message */}
            <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 p-3.5 text-slate-800">
              <p className="text-[12px] leading-relaxed font-medium text-slate-800">
                {promoter.welcomeMessage}
              </p>

              <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <Smartphone className="h-3.5 w-3.5 text-purple-600" />
                    <span>Yape ({promoter.yapeHolder})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onCopyText('Yape', promoter.yapeNumber);
                      setCopiedYape(true);
                      window.setTimeout(() => setCopiedYape(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-extrabold text-slate-900 hover:bg-slate-200 cursor-pointer"
                  >
                    <span>{promoter.yapeNumber}</span>
                    {copiedYape ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3 text-slate-600" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <span className="text-[11px] font-semibold text-slate-600">Tu ID de jugador</span>
                  <button
                    type="button"
                    onClick={() => {
                      onCopyText('ID', playerId);
                      setCopiedId(true);
                      window.setTimeout(() => setCopiedId(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-extrabold text-slate-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <span>{playerId}</span>
                    {copiedId ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3 text-amber-700" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Steps Summary */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
              <div className="font-extrabold text-slate-900">¿Cómo recargar o retirar Créditos?</div>
              <ul className="mt-1.5 space-y-1 text-slate-700">
                <li>1. Yapea el monto al número indicado arriba (S/ 1 = 10 Créditos).</li>
                <li>2. Envía la <b>captura del Yape + tu ID</b> por WhatsApp.</li>
                <li>3. Para retiros, solicita el canje al promotor por WhatsApp.</li>
              </ul>
            </div>

            {/* Direct WhatsApp Actions */}
            <div className="space-y-2 pt-0.5">
              <a
                href={waRecargaHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFocusMode('recarga')}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 text-xs font-extrabold transition ${
                  focusMode === 'recarga'
                    ? 'bg-[#16a34a] text-white shadow-sm hover:bg-[#15803d]'
                    : 'border border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <ArrowDownLeft className="h-4 w-4" />
                  <span>Enviar captura por WhatsApp</span>
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <a
                href={waRetiroHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFocusMode('retiro')}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 text-xs font-extrabold transition ${
                  focusMode === 'retiro'
                    ? 'bg-[#16a34a] text-white shadow-sm hover:bg-[#15803d]'
                    : 'border border-slate-200 bg-white text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <ArrowUpRight className="h-4 w-4" />
                  <span>Solicitar retiro por WhatsApp</span>
                </span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
