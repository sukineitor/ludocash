import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  Coins,
  Inbox,
  LogOut,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  HouseCommissionEntry,
  PaymentRequest,
  PromoterConfig,
  TreasuryLogEntry,
  UserAccount,
  UsersDB,
} from '../types';
import {
  adminApplyBalanceOperation,
  adminFetchHouseCommissions,
  adminFetchPaymentRequests,
  adminFetchRecentUsers,
  adminFetchTreasuryLogs,
  adminLookupUserByPlayerId,
  adminRejectPaymentRequest,
  adminVerifyUserKyc,
  normalizePlayerId,
  savePromoterConfig,
} from '../services/firestoreService';
import { ADMIN_EMAIL } from '../firebase';
import { sound } from '../utils/sound';
import {
  APP_CFG,
  addMovement,
  formatCoins,
  formatCreditsLabel,
  formatDateShort,
  formatMoney,
  loadLocalHouseCommissions,
  loadLocalTreasuryLogs,
  recordLocalTreasuryLog,
  saveLocalHouseFeePct,
} from '../utils/storage';
import { CreditIcon } from './CreditIcon';

interface AdminConsoleProps {
  firebaseEmail: string | null;
  firebaseVerified: boolean;
  onGoogleAdminSignIn: () => Promise<void>;
  promoterConfig: PromoterConfig;
  onPromoterConfigSaved: (cfg: PromoterConfig) => void;
  localDB: UsersDB;
  onUpdateLocalDB: (updater: (draft: UsersDB) => void) => void;
  onExit: () => void;
  initialUnlocked?: boolean;
}

type AdminTab = 'recarga' | 'retiro' | 'solicitudes' | 'empresa' | 'config';

interface LookedUpPlayer {
  source: 'cloud' | 'local';
  uidOrKey: string;
  username: string;
  account: UserAccount;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  firebaseEmail,
  firebaseVerified,
  onGoogleAdminSignIn,
  promoterConfig,
  onPromoterConfigSaved,
  localDB,
  onUpdateLocalDB,
  onExit,
  initialUnlocked = false,
}) => {
  const isGoogleAdmin =
    firebaseVerified &&
    firebaseEmail?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const unlocked = Boolean(initialUnlocked && isGoogleAdmin) || isGoogleAdmin;

  const [tab, setTab] = useState<AdminTab>('recarga');
  const [searchId, setSearchId] = useState('');
  const [searching, setSearching] = useState(false);
  const [target, setTarget] = useState<LookedUpPlayer | null>(null);
  const [recentPlayers, setRecentPlayers] = useState<LookedUpPlayer[]>([]);

  // Recarga state
  const [creditKind, setCreditKind] = useState<'cash' | 'coins'>('cash');
  const [creditAmount, setCreditAmount] = useState('10');
  const [opNote, setOpNote] = useState('');
  const [activeRequestId, setActiveRequestId] = useState<string | undefined>(undefined);

  // Retiro state (entered in Créditos; 10 Cr = S/ 1.00)
  const [withdrawAmount, setWithdrawAmount] = useState('100');
  const [withdrawYape, setWithdrawYape] = useState('');

  // Requests queue & Company ledger
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [commissions, setCommissions] = useState<HouseCommissionEntry[]>([]);
  const [treasuryLogs, setTreasuryLogs] = useState<TreasuryLogEntry[]>([]);
  const [loadingReqs, setLoadingReqs] = useState(false);
  const [zoomProof, setZoomProof] = useState<string | null>(null);

  // Promoter config form
  const [cfgForm, setCfgForm] = useState<PromoterConfig>(promoterConfig);

  const [opBusy, setOpBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ ok: boolean; msg: string } | null>(null);
  const [successToast, setSuccessToast] = useState<{
    kind: 'recarga' | 'retiro';
    title: string;
    subtitle: string;
    amountLabel: string;
  } | null>(null);

  useEffect(() => {
    if (!successToast) return;
    const id = window.setTimeout(() => setSuccessToast(null), 4500);
    return () => window.clearTimeout(id);
  }, [successToast]);

  useEffect(() => {
    setCfgForm(promoterConfig);
  }, [promoterConfig]);

  const loadAdminData = useCallback(async () => {
    setLoadingReqs(true);
    try {
      if (isGoogleAdmin) {
        const [reqs, users, comms, tLogs] = await Promise.all([
          adminFetchPaymentRequests(),
          adminFetchRecentUsers(),
          adminFetchHouseCommissions(),
          adminFetchTreasuryLogs(),
        ]);
        setRequests(reqs);
        setCommissions(comms);
        setTreasuryLogs(tLogs);
        setRecentPlayers(
          users.map((u) => ({
            source: 'cloud',
            uidOrKey: u.uid,
            username: u.username,
            account: u.account,
          }))
        );
      } else {
        const locals: LookedUpPlayer[] = Object.entries(localDB.users).map(([uname, acc]) => ({
          source: 'local',
          uidOrKey: uname,
          username: uname,
          account: acc,
        }));
        setRecentPlayers(locals);
        setCommissions(loadLocalHouseCommissions());
        setTreasuryLogs(loadLocalTreasuryLogs());
      }
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'No se pudieron cargar los datos.',
      });
    } finally {
      setLoadingReqs(false);
    }
  }, [isGoogleAdmin, localDB.users]);

  useEffect(() => {
    if (unlocked) {
      void loadAdminData();
    }
  }, [unlocked, loadAdminData]);

  const handleVerifyTargetKyc = async () => {
    if (!target || target.source !== 'cloud' || !isGoogleAdmin) return;
    setOpBusy(true);
    setStatusBanner(null);
    try {
      await adminVerifyUserKyc(target.uidOrKey);
      setTarget({
        ...target,
        account: { ...target.account, kyc: 'verified' },
      });
      setStatusBanner({
        ok: true,
        msg: `Identidad KYC verificada para ${target.username}.`,
      });
      void loadAdminData();
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'No se pudo verificar la identidad.',
      });
    } finally {
      setOpBusy(false);
    }
  };

  const handleLookup = async (idOverride?: string) => {
    const raw = (idOverride ?? searchId).trim();
    if (!raw) return;
    setStatusBanner(null);
    setSearching(true);
    try {
      if (isGoogleAdmin) {
        const found = await adminLookupUserByPlayerId(raw);
        if (found) {
          setTarget({
            source: 'cloud',
            uidOrKey: found.uid,
            username: found.username,
            account: found.account,
          });
          setSearching(false);
          return;
        }
      }
      // Fallback search in local DB (by playerId or username)
      const norm = normalizePlayerId(raw).toLowerCase();
      const localMatch = Object.entries(localDB.users).find(
        ([uname, acc]) =>
          acc.playerId.toLowerCase() === norm || uname.toLowerCase() === raw.toLowerCase()
      );
      if (localMatch) {
        setTarget({
          source: 'local',
          uidOrKey: localMatch[0],
          username: localMatch[0],
          account: localMatch[1],
        });
      } else {
        setTarget(null);
        setStatusBanner({ ok: false, msg: `No se encontró el ID ${normalizePlayerId(raw)}.` });
      }
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'Error al buscar el ID.',
      });
    } finally {
      setSearching(false);
    }
  };

  const handleExecuteRecarga = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) {
      setStatusBanner({ ok: false, msg: 'Primero busca e ingresa el ID del usuario.' });
      return;
    }
    const val = Number(creditAmount);
    if (!Number.isFinite(val) || val < 1 || !Number.isInteger(val)) {
      setStatusBanner({ ok: false, msg: 'Ingresa un monto entero válido mayor a 0 (sin decimales).' });
      return;
    }
    const amountInt = creditKind === 'cash' ? Math.round(val * 100) : Math.round(val);
    setOpBusy(true);
    setStatusBanner(null);

    try {
      if (target.source === 'cloud') {
        const res = await adminApplyBalanceOperation({
          targetUid: target.uidOrKey,
          operation: creditKind === 'cash' ? 'recarga_cash' : 'recarga_coins',
          amountValue: amountInt,
          note: opNote || 'Captura Yape verificada',
          handledBy: firebaseEmail || 'LudoCash',
          requestId: activeRequestId,
        });
        setTarget({
          ...target,
          account: { ...target.account, balance: res.newBalance, coins: res.newCoins },
        });
      } else {
        let updatedAcc = target.account;
        onUpdateLocalDB((draft) => {
          const u = draft.users[target.uidOrKey];
          if (!u) return;
          if (creditKind === 'cash') {
            u.balance += amountInt;
            addMovement(u, {
              kind: 'recarga',
              title: 'Recarga de Créditos',
              detail: opNote || 'Verificado por promotor',
              amount: amountInt,
              amount0: amountInt,
              status: 'paid',
            });
          } else {
            u.coins += amountInt;
            addMovement(u, {
              kind: 'recarga',
              title: 'Recarga de Monedas',
              detail: opNote || 'Acreditado por promotor',
              amount: 0,
              amount0: 0,
              status: 'paid',
              coinsEarned: amountInt,
              coinDelta: amountInt,
            });
          }
          updatedAcc = { ...u };
        });
        recordLocalTreasuryLog({
          targetUid: target.uidOrKey,
          playerId: target.account.playerId,
          username: target.username,
          operation: creditKind === 'cash' ? 'recarga_cash' : 'recarga_coins',
          amountValue: amountInt,
          note: opNote || 'Captura Yape verificada',
          handledBy: firebaseEmail || 'LudoCash',
        });
        setTarget({ ...target, account: updatedAcc });
      }

      const amountLabel =
        creditKind === 'cash' ? formatCreditsLabel(amountInt) : `${amountInt.toLocaleString('es-PE')} 🪙`;
      setStatusBanner({
        ok: true,
        msg:
          creditKind === 'cash'
            ? `Recargados ${formatCreditsLabel(amountInt)} (${formatMoney(amountInt)}) a ${target.username}.`
            : `Acreditadas ${amountInt.toLocaleString('es-PE')} monedas a ${target.username}.`,
      });
      setSuccessToast({
        kind: 'recarga',
        title: 'Recarga exitosa',
        subtitle: `${target.username} · ${target.account.playerId}`,
        amountLabel: `+${amountLabel}`,
      });
      sound.playGoal();
      setActiveRequestId(undefined);
      setOpNote('');
      void loadAdminData();
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'Error al aplicar la recarga.',
      });
    } finally {
      setOpBusy(false);
    }
  };

  const handleExecuteRetiro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) {
      setStatusBanner({ ok: false, msg: 'Primero busca el ID del usuario.' });
      return;
    }
    const val = Number(withdrawAmount);
    if (!Number.isFinite(val) || val < 1 || !Number.isInteger(val)) {
      setStatusBanner({ ok: false, msg: 'Ingresa Créditos enteros válidos (sin decimales).' });
      return;
    }
    // 10 Créditos = S/ 1.00 (100 cents) -> 1 Crédito = 10 cents
    const cents = Math.round(val) * 10;
    if (cents > Math.floor(target.account.balance)) {
      setStatusBanner({ ok: false, msg: 'Créditos insuficientes.' });
      return;
    }

    setOpBusy(true);
    setStatusBanner(null);
    try {
      const yapeInfo = withdrawYape.trim()
        ? `Yape ${withdrawYape.trim()} (${formatMoney(cents)})`
        : `Retiro ${formatMoney(cents)}`;

      if (target.source === 'cloud') {
        const res = await adminApplyBalanceOperation({
          targetUid: target.uidOrKey,
          operation: 'retiro_cash',
          amountValue: cents,
          note: yapeInfo,
          handledBy: firebaseEmail || 'LudoCash',
          requestId: activeRequestId,
        });
        setTarget({
          ...target,
          account: { ...target.account, balance: res.newBalance, coins: res.newCoins },
        });
      } else {
        let updatedAcc = target.account;
        onUpdateLocalDB((draft) => {
          const u = draft.users[target.uidOrKey];
          if (!u) return;
          u.balance = Math.max(0, u.balance - cents);
          addMovement(u, {
            kind: 'retiro',
            title: 'Retiro de Créditos',
            detail: yapeInfo,
            amount: -cents,
            amount0: 0,
            status: 'paid',
          });
          updatedAcc = { ...u };
        });
        recordLocalTreasuryLog({
          targetUid: target.uidOrKey,
          playerId: target.account.playerId,
          username: target.username,
          operation: 'retiro_cash',
          amountValue: cents,
          note: yapeInfo,
          handledBy: firebaseEmail || 'LudoCash',
        });
        setTarget({ ...target, account: updatedAcc });
      }

      setStatusBanner({
        ok: true,
        msg: `Descontados ${formatCreditsLabel(cents)}. Yapear ${formatMoney(cents)} a ${target.username}.`,
      });
      setSuccessToast({
        kind: 'retiro',
        title: 'Retiro exitoso',
        subtitle: `Yapear ${formatMoney(cents)} · ${target.username}`,
        amountLabel: `-${formatCreditsLabel(cents)}`,
      });
      sound.playGoal();
      setActiveRequestId(undefined);
      setWithdrawYape('');
      void loadAdminData();
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'No se pudo procesar el retiro.',
      });
    } finally {
      setOpBusy(false);
    }
  };

  const handleSavePromoter = async (e: React.FormEvent) => {
    e.preventDefault();
    setOpBusy(true);
    setStatusBanner(null);
    const feePct = Math.max(
      0,
      Math.min(25, Math.round(Number(cfgForm.houseFeePct ?? APP_CFG.houseFeePct)))
    );
    const normalizedCfg: PromoterConfig = { ...cfgForm, houseFeePct: feePct };
    try {
      if (isGoogleAdmin) {
        await savePromoterConfig(normalizedCfg);
      }
      saveLocalHouseFeePct(feePct);
      onPromoterConfigSaved(normalizedCfg);
      setStatusBanner({ ok: true, msg: 'Configuración guardada correctamente.' });
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'No se pudo guardar la configuración.',
      });
    } finally {
      setOpBusy(false);
    }
  };

  const handleSaveCommissionRate = async (newPct: number) => {
    const clamped = Math.max(0, Math.min(25, Math.round(newPct)));
    const nextCfg: PromoterConfig = { ...cfgForm, houseFeePct: clamped };
    setCfgForm(nextCfg);
    setOpBusy(true);
    setStatusBanner(null);
    try {
      if (isGoogleAdmin) {
        await savePromoterConfig(nextCfg);
      }
      saveLocalHouseFeePct(clamped);
      onPromoterConfigSaved(nextCfg);
      setStatusBanner({
        ok: true,
        msg: `Comisión interna actualizada a ${clamped}% (invisible para jugadores).`,
      });
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'No se pudo actualizar la comisión.',
      });
    } finally {
      setOpBusy(false);
    }
  };

  const handleUseRequest = async (req: PaymentRequest) => {
    setActiveRequestId(req.id);
    setSearchId(req.playerId);
    if (req.kind === 'recarga') {
      setTab('recarga');
      setCreditKind('cash');
      setCreditAmount(String(Math.max(1, Math.round(req.requestedAmountCents / 100))));
      setOpNote(req.note || 'Yape verificado');
    } else {
      setTab('retiro');
      setWithdrawAmount(String(Math.max(1, Math.floor(req.requestedAmountCents / 10))));
      setWithdrawYape(req.yapeTarget);
    }
    await handleLookup(req.playerId);
  };

  const handleRejectReq = async (reqId: string) => {
    try {
      await adminRejectPaymentRequest(reqId, 'Comprobante no válido', firebaseEmail || 'LudoCash');
      void loadAdminData();
    } catch (err) {
      setStatusBanner({
        ok: false,
        msg: err instanceof Error ? err.message : 'Error al rechazar.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] overflow-y-auto px-4 py-6 sm:py-10"
      style={{
        background:
          'linear-gradient(155deg, rgba(12,12,15,1) 0%, rgba(28,27,24,0.98) 48%, rgba(242,234,218,0.96) 100%)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif',
      }}
    >
      {/* Floating iOS Notification Banner on Successful Recarga / Retiro */}
      {successToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-4 z-[120] flex w-[calc(100vw-32px)] max-w-[420px] -translate-x-1/2 items-center gap-3 rounded-[22px] px-4 py-3.5 shadow-[0_22px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
          style={{
            background:
              'linear-gradient(145deg, rgba(255,255,255,0.98), rgba(246,240,228,0.96))',
            border: '1px solid rgba(255,255,255,0.9)',
            color: 'rgba(18,18,22,0.96)',
          }}
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
            style={{
              background:
                successToast.kind === 'recarga'
                  ? 'linear-gradient(145deg, rgba(16,185,129,0.98), rgba(5,150,105,0.95))'
                  : 'linear-gradient(145deg, rgba(18,18,22,0.96), rgba(54,50,44,0.94))',
            }}
          >
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-extrabold tracking-tight">
                {successToast.title}
              </span>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums"
                style={{
                  background: 'rgba(18,18,22,0.08)',
                  color: 'rgba(18,18,22,0.96)',
                }}
              >
                {successToast.amountLabel}
              </span>
            </div>
            <div className="truncate text-xs font-medium text-[rgba(28,28,32,0.68)]">
              {successToast.subtitle}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessToast(null)}
            aria-label="Cerrar notificación"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(18,18,22,0.08)] text-[rgba(18,18,22,0.7)] hover:bg-[rgba(18,18,22,0.14)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-[780px] space-y-4">
        {/* Top iOS Bar */}
        <header
          className="flex items-center justify-between gap-3 rounded-[22px] px-4 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-2xl"
          style={{
            background:
              'linear-gradient(135deg, rgba(18,18,22,0.92), rgba(44,41,37,0.88))',
            border: '1px solid rgba(255,255,255,0.16)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[rgba(18,18,22,0.96)] shadow-sm"
              style={{
                background:
                  'linear-gradient(145deg, rgba(255,255,255,0.98), rgba(240,231,214,0.92))',
              }}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-[rgba(255,252,246,0.98)]">
                LudoCash Admin
              </div>
              <div className="truncate text-[11px] text-[rgba(240,231,214,0.72)]">
                {isGoogleAdmin
                  ? `Nube · ${firebaseEmail}`
                  : unlocked
                    ? 'Panel Promotor'
                    : 'Acceso restringido'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-95 cursor-pointer"
            style={{
              background: 'rgba(255,255,255,0.14)',
              color: 'rgba(255,252,246,0.96)',
              border: '1px solid rgba(255,255,255,0.18)',
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Salir</span>
          </button>
        </header>

        {/* GOOGLE ADMIN LOGIN GATE (Server-verified Firebase Auth only) */}
        {!unlocked ? (
          <div
            className="mx-auto max-w-[420px] rounded-[28px] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.35)] backdrop-blur-2xl"
            style={{
              background:
                'linear-gradient(160deg, rgba(255,255,255,0.94), rgba(246,240,228,0.90))',
              border: '1px solid rgba(255,255,255,0.75)',
              color: 'rgba(18,18,22,0.95)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-2xl text-white"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(16,16,20,0.96), rgba(52,49,44,0.92))',
                }}
              >
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">Acceso Promotor</h2>
                <p className="text-xs text-[rgba(28,28,32,0.62)]">
                  Autenticación segura con cuenta oficial
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[rgba(28,28,32,0.76)]">
              Por seguridad del sistema y protección de saldos, el panel de administrador solo está habilitado para la cuenta Google oficial del administrador.
            </p>

            {firebaseEmail && !isGoogleAdmin && (
              <div className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                La sesión actual ({firebaseEmail}) no tiene permisos de administrador.
              </div>
            )}

            <button
              type="button"
              onClick={onGoogleAdminSignIn}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[16px] text-sm font-bold text-[#faf6ee] shadow-lg transition active:scale-[0.98] cursor-pointer"
              style={{
                background:
                  'linear-gradient(135deg, rgba(16,16,20,0.96), rgba(50,47,42,0.94))',
              }}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Entrar con Google Autorizado</span>
            </button>
          </div>
        ) : (
          <>

            {/* iOS Segmented Tab Bar */}
            <div
              className="grid grid-cols-5 gap-1 rounded-[18px] p-1.5 backdrop-blur-2xl"
              style={{
                background: 'rgba(255,255,255,0.22)',
                border: '1px solid rgba(255,255,255,0.28)',
              }}
            >
              {(
                [
                  { id: 'recarga', label: 'Recargar', icon: <ArrowDownLeft className="h-3.5 w-3.5" /> },
                  { id: 'retiro', label: 'Retirar', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
                  {
                    id: 'solicitudes',
                    label: `Pedidos${
                      requests.filter((r) => r.status === 'pending').length > 0
                        ? ` (${requests.filter((r) => r.status === 'pending').length})`
                        : ''
                    }`,
                    icon: <Inbox className="h-3.5 w-3.5" />,
                  },
                  { id: 'empresa', label: 'Empresa', icon: <BarChart3 className="h-3.5 w-3.5" /> },
                  { id: 'config', label: 'Promotor', icon: <Settings className="h-3.5 w-3.5" /> },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setStatusBanner(null);
                    }}
                    className="flex items-center justify-center gap-1 rounded-[14px] px-1 py-2.5 text-[11px] font-bold transition-all sm:text-xs cursor-pointer"
                    style={
                      active
                        ? {
                            background:
                              'linear-gradient(145deg, rgba(255,255,255,0.98), rgba(246,240,228,0.95))',
                            color: 'rgba(18,18,22,0.96)',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                          }
                        : {
                            color: 'rgba(255,250,242,0.88)',
                          }
                    }
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {statusBanner && (
              <div
                className="flex items-center justify-between gap-2 rounded-[16px] px-4 py-3 text-xs font-semibold backdrop-blur-xl"
                style={{
                  background: statusBanner.ok
                    ? 'rgba(255,255,255,0.95)'
                    : 'rgba(35,18,20,0.94)',
                  border: statusBanner.ok
                    ? '1px solid rgba(18,18,22,0.14)'
                    : '1px solid rgba(255,120,120,0.45)',
                  color: statusBanner.ok ? 'rgba(18,18,22,0.95)' : '#ffd4d4',
                }}
              >
                <span>{statusBanner.msg}</span>
                <button
                  type="button"
                  onClick={() => setStatusBanner(null)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* RECARGAR OR RETIRAR VIEW */}
            {(tab === 'recarga' || tab === 'retiro') && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Left Card: Search User by ID */}
                <div
                  className="rounded-[24px] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
                  style={{
                    background:
                      'linear-gradient(160deg, rgba(255,255,255,0.95), rgba(245,238,225,0.90))',
                    border: '1px solid rgba(255,255,255,0.75)',
                    color: 'rgba(18,18,22,0.95)',
                  }}
                >
                  <h3 className="text-sm font-bold tracking-tight">1. Jugador por ID</h3>
                  <div className="mt-2.5 flex gap-2">
                    <input
                      value={searchId}
                      onChange={(e) => setSearchId(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && void handleLookup()}
                      placeholder="LC-144023"
                      className="min-h-[42px] flex-1 rounded-[14px] px-3 text-sm font-mono font-bold uppercase outline-none"
                      style={{
                        background: 'rgba(18,18,22,0.06)',
                        border: '1px solid rgba(18,18,22,0.12)',
                      }}
                    />
                    <button
                      type="button"
                      disabled={searching}
                      onClick={() => void handleLookup()}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[14px] px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(16,16,20,0.96), rgba(45,42,38,0.92))',
                      }}
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{searching ? '…' : 'Buscar'}</span>
                    </button>
                  </div>

                  {/* Quick Player Chips */}
                  {recentPlayers.length > 0 && (
                    <div className="mt-3">
                      <div className="mb-1.5 text-[11px] font-semibold text-[rgba(28,28,32,0.58)]">
                        Recientes
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentPlayers.slice(0, 6).map((p) => (
                          <button
                            key={p.uidOrKey}
                            type="button"
                            onClick={() => {
                              setSearchId(p.account.playerId);
                              setTarget(p);
                            }}
                            className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                            style={{
                              background:
                                target?.account.playerId === p.account.playerId
                                  ? 'rgba(18,18,22,0.94)'
                                  : 'rgba(18,18,22,0.07)',
                              color:
                                target?.account.playerId === p.account.playerId
                                  ? '#faf6ee'
                                  : 'rgba(18,18,22,0.85)',
                            }}
                          >
                            {p.username} · {p.account.playerId}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Selected Player Summary Card */}
                  {target && (
                    <div
                      className="mt-4 rounded-[18px] p-4"
                      style={{
                        background:
                          'linear-gradient(145deg, rgba(16,16,20,0.96), rgba(38,36,33,0.92))',
                        color: 'rgba(250,245,234,0.98)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <UserCheck className="h-4 w-4 text-[rgba(244,232,208,0.9)]" />
                          <span className="truncate text-sm font-bold">{target.username}</span>
                        </div>
                        <span
                          className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold"
                          style={{ background: 'rgba(255,255,255,0.14)' }}
                        >
                          {target.account.playerId}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div
                          className="rounded-[12px] p-2.5"
                          style={{ background: 'rgba(255,255,255,0.08)' }}
                        >
                          <div className="text-[10px] text-[rgba(245,238,225,0.68)]">
                            Créditos ({formatMoney(target.account.balance)})
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-lg font-extrabold tabular-nums">
                            <CreditIcon className="h-5 w-5" />
                            <span>{formatCreditsLabel(target.account.balance)}</span>
                          </div>
                        </div>
                        <div
                          className="rounded-[12px] p-2.5"
                          style={{ background: 'rgba(255,255,255,0.08)' }}
                        >
                          <div className="text-[10px] text-[rgba(245,238,225,0.68)]">
                            Oro gratis
                          </div>
                          <div className="mt-0.5 text-lg font-extrabold tabular-nums">
                            🪙 {formatCoins(target.account.coins)}
                          </div>
                        </div>
                      </div>

                      {target.source === 'cloud' && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[12px] px-2.5 py-2 text-[11px]" style={{ background: 'rgba(255,255,255,0.06)' }}>
                          <span>
                            KYC:{' '}
                            <b className={target.account.kyc === 'verified' ? 'text-emerald-300' : 'text-amber-300'}>
                              {target.account.kyc === 'verified'
                                ? 'Verificada'
                                : target.account.kyc === 'pending'
                                  ? 'Pendiente'
                                  : 'Sin verificar'}
                            </b>
                          </span>
                          {target.account.kyc !== 'verified' && (
                            <button
                              type="button"
                              disabled={opBusy}
                              onClick={() => void handleVerifyTargetKyc()}
                              className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
                            >
                              Aprobar KYC
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Card: Recarga or Retiro Form */}
                <div
                  className="rounded-[24px] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
                  style={{
                    background:
                      'linear-gradient(160deg, rgba(255,255,255,0.95), rgba(245,238,225,0.90))',
                    border: '1px solid rgba(255,255,255,0.75)',
                    color: 'rgba(18,18,22,0.95)',
                  }}
                >
                  {tab === 'recarga' ? (
                    <form onSubmit={handleExecuteRecarga} className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold tracking-tight">2. Recargar</h3>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{ background: 'rgba(18,18,22,0.08)' }}
                        >
                          S/ 1 = 10 Cr
                        </span>
                      </div>

                      <div
                        className="grid grid-cols-2 gap-1 rounded-[14px] p-1"
                        style={{ background: 'rgba(18,18,22,0.07)' }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCreditKind('cash');
                            setCreditAmount('10');
                          }}
                          className="flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold transition cursor-pointer"
                          style={
                            creditKind === 'cash'
                              ? {
                                  background: 'rgba(255,255,255,0.96)',
                                  color: 'rgba(18,18,22,0.96)',
                                }
                              : { color: 'rgba(18,18,22,0.62)' }
                          }
                        >
                          <CreditIcon className="h-3.5 w-3.5" />
                          <span>Yape → Créditos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCreditKind('coins');
                            setCreditAmount('5000');
                          }}
                          className="flex items-center justify-center gap-1 rounded-[10px] py-2 text-xs font-bold transition cursor-pointer"
                          style={
                            creditKind === 'coins'
                              ? {
                                  background: 'rgba(255,255,255,0.96)',
                                  color: 'rgba(18,18,22,0.96)',
                                }
                              : { color: 'rgba(18,18,22,0.62)' }
                          }
                        >
                          <Coins className="h-3.5 w-3.5" />
                          <span>Oro</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {(creditKind === 'cash'
                          ? ['5', '10', '20', '50']
                          : ['2500', '5000', '10000', '25000']
                        ).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCreditAmount(preset)}
                            className="rounded-[12px] py-1.5 text-xs font-bold transition cursor-pointer"
                            style={{
                              background:
                                creditAmount === preset
                                  ? 'rgba(18,18,22,0.92)'
                                  : 'rgba(18,18,22,0.07)',
                              color:
                                creditAmount === preset ? '#faf6ee' : 'rgba(18,18,22,0.85)',
                            }}
                          >
                            {creditKind === 'cash'
                              ? `S/ ${preset}`
                              : Number(preset).toLocaleString('es-PE')}
                          </button>
                        ))}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[rgba(28,28,32,0.68)]">
                          {creditKind === 'cash' ? 'Monto Yape (S/)' : 'Cantidad de oro'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="1"
                          value={creditAmount}
                          onChange={(e) => setCreditAmount(e.target.value)}
                          className="min-h-[44px] w-full rounded-[14px] px-3.5 text-base font-extrabold tabular-nums outline-none"
                          style={{
                            background: 'rgba(18,18,22,0.06)',
                            border: '1px solid rgba(18,18,22,0.12)',
                          }}
                        />
                      </div>

                      {creditKind === 'cash' && (
                        <div
                          className="flex items-center justify-between rounded-[14px] px-3.5 py-2.5"
                          style={{
                            background:
                              'linear-gradient(145deg, rgba(16,16,20,0.96), rgba(40,38,34,0.94))',
                            color: '#faf6ee',
                          }}
                        >
                          <span className="text-xs font-semibold text-[rgba(250,246,238,0.72)]">
                            Créditos a enviar
                          </span>
                          <span className="flex items-center gap-1.5 text-base font-extrabold tabular-nums">
                            <CreditIcon className="h-4 w-4" />
                            <span>
                              +{Math.round((Number(creditAmount) || 0) * 10).toLocaleString('es-PE')} Cr
                            </span>
                          </span>
                        </div>
                      )}

                      <input
                        value={opNote}
                        onChange={(e) => setOpNote(e.target.value)}
                        placeholder="Referencia Yape (opcional)"
                        className="min-h-[40px] w-full rounded-[14px] px-3 text-xs outline-none"
                        style={{
                          background: 'rgba(18,18,22,0.05)',
                          border: '1px solid rgba(18,18,22,0.10)',
                        }}
                      />

                      <button
                        type="submit"
                        disabled={opBusy || !target}
                        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[16px] text-sm font-bold text-[#faf6ee] shadow-lg transition active:scale-[0.98] disabled:opacity-45 cursor-pointer"
                        style={{
                          background:
                            'linear-gradient(135deg, rgba(14,14,18,0.96), rgba(46,43,39,0.94))',
                        }}
                      >
                        <Check className="h-4 w-4" />
                        <span>{opBusy ? 'Acreditando…' : 'Acreditar'}</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleExecuteRetiro} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold tracking-tight">2. Retirar</h3>
                        {target && (
                          <button
                            type="button"
                            onClick={() =>
                              setWithdrawAmount(
                                String(Math.floor(target.account.balance / 10))
                              )
                            }
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer"
                            style={{ background: 'rgba(18,18,22,0.10)' }}
                          >
                            Todo ({formatCreditsLabel(target.account.balance)})
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {['50', '100', '200', '500'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setWithdrawAmount(preset)}
                            className="rounded-[12px] py-1.5 text-xs font-bold transition cursor-pointer"
                            style={{
                              background:
                                withdrawAmount === preset
                                  ? 'rgba(18,18,22,0.92)'
                                  : 'rgba(18,18,22,0.07)',
                              color:
                                withdrawAmount === preset ? '#faf6ee' : 'rgba(18,18,22,0.85)',
                            }}
                          >
                            {preset} Cr
                          </button>
                        ))}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[rgba(28,28,32,0.68)]">
                          Créditos a retirar (10 Cr = S/ 1.00)
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="1"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          className="min-h-[44px] w-full rounded-[14px] px-3.5 text-base font-extrabold tabular-nums outline-none"
                          style={{
                            background: 'rgba(18,18,22,0.06)',
                            border: '1px solid rgba(18,18,22,0.12)',
                          }}
                        />
                      </div>

                      <div
                        className="flex items-center justify-between rounded-[14px] px-3.5 py-2.5"
                        style={{
                          background:
                            'linear-gradient(145deg, rgba(16,16,20,0.96), rgba(40,38,34,0.94))',
                          color: '#faf6ee',
                        }}
                      >
                        <span className="text-xs font-semibold text-[rgba(250,246,238,0.72)]">
                          Yapear al usuario
                        </span>
                        <span className="text-base font-extrabold tabular-nums text-emerald-300">
                          {formatMoney(Math.round((Number(withdrawAmount) || 0) * 10))}
                        </span>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[rgba(28,28,32,0.68)]">
                          Yape destino
                        </label>
                        <input
                          value={withdrawYape}
                          onChange={(e) => setWithdrawYape(e.target.value)}
                          placeholder="900543725 · Titular"
                          className="min-h-[42px] w-full rounded-[14px] px-3 text-xs outline-none"
                          style={{
                            background: 'rgba(18,18,22,0.06)',
                            border: '1px solid rgba(18,18,22,0.12)',
                          }}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={opBusy || !target}
                        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[16px] text-sm font-bold text-[#faf6ee] shadow-lg transition active:scale-[0.98] disabled:opacity-45 cursor-pointer"
                        style={{
                          background:
                            'linear-gradient(135deg, rgba(14,14,18,0.96), rgba(46,43,39,0.94))',
                        }}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                        <span>{opBusy ? 'Procesando…' : 'Descontar y Retirar'}</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* SOLICITUDES VIEW */}
            {tab === 'solicitudes' && (
              <div
                className="rounded-[24px] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
                style={{
                  background:
                    'linear-gradient(160deg, rgba(255,255,255,0.95), rgba(245,238,225,0.90))',
                  border: '1px solid rgba(255,255,255,0.75)',
                  color: 'rgba(18,18,22,0.95)',
                }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Comprobantes y Solicitudes</h3>
                  <button
                    type="button"
                    onClick={() => void loadAdminData()}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{ background: 'rgba(18,18,22,0.08)' }}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingReqs ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                  </button>
                </div>

                {requests.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[rgba(28,28,32,0.58)]">
                    No hay solicitudes pendientes.
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {requests.map((req) => (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center gap-3 rounded-[18px] p-3"
                        style={{
                          background: 'rgba(18,18,22,0.04)',
                          border: '1px solid rgba(18,18,22,0.10)',
                        }}
                      >
                        {req.proofImage ? (
                          <button
                            type="button"
                            onClick={() => setZoomProof(req.proofImage)}
                            className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] border border-black/15 cursor-pointer"
                          >
                            <img
                              src={req.proofImage}
                              alt="Captura Yape"
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ) : (
                          <div
                            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px]"
                            style={{ background: 'rgba(18,18,22,0.08)' }}
                          >
                            {req.kind === 'recarga' ? (
                              <ArrowDownLeft className="h-5 w-5" />
                            ) : (
                              <ArrowUpRight className="h-5 w-5" />
                            )}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold">
                              {req.kind === 'recarga' ? 'Recarga' : 'Retiro'} · {req.username}
                            </span>
                            <span className="font-mono text-[11px] font-bold opacity-70">
                              {req.playerId}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold tabular-nums">
                            {formatCreditsLabel(req.requestedAmountCents)} ({formatMoney(req.requestedAmountCents)})
                            {req.yapeTarget ? ` · Yape: ${req.yapeTarget}` : ''}
                          </div>
                          <div className="text-[10px] opacity-65">
                            {formatDateShort(req.createdAt)}
                            {req.note ? ` · ${req.note}` : ''}
                          </div>
                        </div>

                        {req.status === 'pending' ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleUseRequest(req)}
                              className="rounded-full px-3 py-1.5 text-xs font-bold text-[#faf6ee] cursor-pointer"
                              style={{ background: 'rgba(18,18,22,0.92)' }}
                            >
                              Atender
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRejectReq(req.id)}
                              className="rounded-full px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                              style={{ background: 'rgba(18,18,22,0.10)' }}
                            >
                              Rechazar
                            </button>
                          </div>
                        ) : (
                          <span
                            className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                            style={{
                              background:
                                req.status === 'completed'
                                  ? 'rgba(18,18,22,0.92)'
                                  : 'rgba(18,18,22,0.10)',
                              color: req.status === 'completed' ? '#faf6ee' : 'rgba(18,18,22,0.7)',
                            }}
                          >
                            {req.status === 'completed' ? 'Atendido' : 'Rechazado'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* EMPRESA / COMISIONES INTERNAS VIEW */}
            {tab === 'empresa' &&
              (() => {
                const matchComms = commissions.filter(
                  (c) =>
                    c.entryType === 'match' ||
                    c.entryType === 'claw' ||
                    c.entryType === 'taiwan_bingo' ||
                    c.entryType === 'dice' ||
                    c.entryType === 'wheel' ||
                    c.entryType === 'mines' ||
                    c.entryType === 'roulette' ||
                    c.entryType === 'crash'
                );
                const shopSales = commissions.filter((c) => c.entryType === 'shop');
                const totalMatchFeeCents = matchComms.reduce((s, c) => s + c.feeCents, 0);
                const totalShopCents = shopSales.reduce((s, c) => s + c.feeCents, 0);
                const totalRechargedCents = treasuryLogs
                  .filter((t) => t.operation === 'recarga_cash')
                  .reduce((s, t) => s + t.amountValue, 0);
                const totalWithdrawnCents = treasuryLogs
                  .filter((t) => t.operation === 'retiro_cash')
                  .reduce((s, t) => s + t.amountValue, 0);
                const netYapeCajaCents = totalRechargedCents - totalWithdrawnCents;
                const circulatingCreditsCents = recentPlayers.reduce(
                  (s, p) => s + p.account.balance,
                  0
                );
                const activeFeePct = cfgForm.houseFeePct ?? APP_CFG.houseFeePct;

                return (
                  <div className="space-y-4">
                    {/* KPI Grid */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div
                        className="rounded-[20px] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.22)]"
                        style={{
                          background:
                            'linear-gradient(145deg, rgba(16,16,20,0.96), rgba(38,36,33,0.92))',
                          color: 'rgba(250,245,234,0.98)',
                        }}
                      >
                        <div className="text-[11px] font-semibold text-[rgba(245,238,225,0.68)]">
                          Comisión partidas
                        </div>
                        <div className="mt-1 text-xl font-extrabold tabular-nums">
                          {formatMoney(totalMatchFeeCents)}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[rgba(245,238,225,0.72)]">
                          <CreditIcon className="h-3.5 w-3.5" />
                          <span>
                            {formatCreditsLabel(totalMatchFeeCents)} · {matchComms.length} partidas
                          </span>
                        </div>
                      </div>

                      <div
                        className="rounded-[20px] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.16)]"
                        style={{
                          background:
                            'linear-gradient(160deg, rgba(255,255,255,0.96), rgba(245,238,225,0.92))',
                          color: 'rgba(18,18,22,0.95)',
                        }}
                      >
                        <div className="text-[11px] font-semibold text-[rgba(28,28,32,0.60)]">
                          Ventas tienda
                        </div>
                        <div className="mt-1 text-xl font-extrabold tabular-nums">
                          {formatMoney(totalShopCents)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[rgba(28,28,32,0.65)]">
                          {formatCreditsLabel(totalShopCents)} · {shopSales.length} compras
                        </div>
                      </div>

                      <div
                        className="rounded-[20px] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.16)]"
                        style={{
                          background:
                            'linear-gradient(160deg, rgba(255,255,255,0.96), rgba(245,238,225,0.92))',
                          color: 'rgba(18,18,22,0.95)',
                        }}
                      >
                        <div className="text-[11px] font-semibold text-[rgba(28,28,32,0.60)]">
                          Caja Yape neta
                        </div>
                        <div className="mt-1 text-xl font-extrabold tabular-nums">
                          {formatMoney(netYapeCajaCents)}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[rgba(28,28,32,0.65)]">
                          +{formatMoney(totalRechargedCents)} / -{formatMoney(totalWithdrawnCents)}
                        </div>
                      </div>

                      <div
                        className="rounded-[20px] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.16)]"
                        style={{
                          background:
                            'linear-gradient(160deg, rgba(255,255,255,0.96), rgba(245,238,225,0.92))',
                          color: 'rgba(18,18,22,0.95)',
                        }}
                      >
                        <div className="text-[11px] font-semibold text-[rgba(28,28,32,0.60)]">
                          Créditos en cuentas
                        </div>
                        <div className="mt-1 text-xl font-extrabold tabular-nums">
                          {formatCreditsLabel(circulatingCreditsCents)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[rgba(28,28,32,0.65)]">
                          Equiv. {formatMoney(circulatingCreditsCents)}
                        </div>
                      </div>
                    </div>

                    {/* Commission Rate Setting (Internal Only) */}
                    <div
                      className="rounded-[24px] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
                      style={{
                        background:
                          'linear-gradient(160deg, rgba(255,255,255,0.95), rgba(245,238,225,0.90))',
                        border: '1px solid rgba(255,255,255,0.75)',
                        color: 'rgba(18,18,22,0.95)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold">Comisión por partida (%)</h3>
                          <p className="text-[11px] text-[rgba(28,28,32,0.64)]">
                            Descuento automático del pozo (interno).
                          </p>
                        </div>
                        <span
                          className="rounded-full px-3 py-1 text-xs font-extrabold"
                          style={{ background: 'rgba(18,18,22,0.92)', color: '#faf6ee' }}
                        >
                          {activeFeePct}%
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {[3, 5, 8, 10, 15].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            disabled={opBusy}
                            onClick={() => void handleSaveCommissionRate(pct)}
                            className="rounded-[12px] px-3.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                            style={{
                              background:
                                activeFeePct === pct
                                  ? 'rgba(18,18,22,0.94)'
                                  : 'rgba(18,18,22,0.08)',
                              color: activeFeePct === pct ? '#faf6ee' : 'rgba(18,18,22,0.88)',
                            }}
                          >
                            {pct}%
                          </button>
                        ))}
                        <div className="ml-auto flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={25}
                            value={activeFeePct}
                            onChange={(e) =>
                              setCfgForm({
                                ...cfgForm,
                                houseFeePct: Math.max(0, Math.min(25, Math.round(Number(e.target.value) || 0))),
                              })
                            }
                            className="h-9 w-16 rounded-[10px] px-2 text-center text-xs font-extrabold outline-none"
                            style={{
                              background: 'rgba(18,18,22,0.06)',
                              border: '1px solid rgba(18,18,22,0.14)',
                            }}
                          />
                          <button
                            type="button"
                            disabled={opBusy}
                            onClick={() => void handleSaveCommissionRate(activeFeePct)}
                            className="h-9 rounded-[10px] px-3 text-xs font-bold text-[#faf6ee] cursor-pointer disabled:opacity-50"
                            style={{ background: 'rgba(18,18,22,0.92)' }}
                          >
                            Guardar %
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Recent Commissions Ledger */}
                    <div
                      className="rounded-[24px] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
                      style={{
                        background:
                          'linear-gradient(160deg, rgba(255,255,255,0.95), rgba(245,238,225,0.90))',
                        border: '1px solid rgba(255,255,255,0.75)',
                        color: 'rgba(18,18,22,0.95)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold">Ingresos internos registrados</h3>
                        <button
                          type="button"
                          onClick={() => void loadAdminData()}
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{ background: 'rgba(18,18,22,0.08)' }}
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${loadingReqs ? 'animate-spin' : ''}`} />
                          <span>Actualizar</span>
                        </button>
                      </div>

                      {commissions.length === 0 ? (
                        <div className="py-8 text-center text-xs text-[rgba(28,28,32,0.58)]">
                          Aún no hay partidas con Créditos registradas.
                        </div>
                      ) : (
                        <div className="mt-3 max-h-[280px] space-y-2 overflow-y-auto pr-1">
                          {commissions.slice(0, 30).map((c) => (
                            <div
                              key={c.id}
                              className="flex items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-xs"
                              style={{
                                background: 'rgba(18,18,22,0.05)',
                                border: '1px solid rgba(18,18,22,0.08)',
                              }}
                            >
                              <div className="min-w-0">
                                <div className="truncate font-bold">
                                  {c.entryType === 'shop'
                                    ? 'Tienda'
                                    : c.entryType === 'claw'
                                      ? 'Garra Gold'
                                      : c.entryType === 'taiwan_bingo'
                                        ? 'Bingo Taiwanés'
                                        : c.entryType === 'dice'
                                          ? 'Dados de Oro'
                                          : c.entryType === 'wheel'
                                            ? 'Rueda Imperial'
                                            : c.entryType === 'mines'
                                              ? 'Minas (Hist.)'
                                              : c.entryType === 'roulette'
                                                ? 'Ruleta (Hist.)'
                                                : c.entryType === 'crash'
                                                  ? 'Cohete (Hist.)'
                                                  : c.mode === 'classic'
                                                    ? 'Clásico'
                                                    : c.mode}{' '}
                                  · {c.username}{' '}
                                  <span className="font-mono text-[10px] opacity-65">
                                    ({c.playerId})
                                  </span>
                                </div>
                                <div className="text-[10px] text-[rgba(28,28,32,0.62)]">
                                  {formatDateShort(c.createdAt)} · Pozo {formatCreditsLabel(c.potCents)} ·{' '}
                                  {c.entryType === 'shop'
                                    ? 'Venta directa'
                                    : c.entryType === 'claw' ||
                                        c.entryType === 'taiwan_bingo' ||
                                        c.entryType === 'dice' ||
                                        c.entryType === 'wheel' ||
                                        c.entryType === 'mines' ||
                                        c.entryType === 'roulette' ||
                                        c.entryType === 'crash'
                                      ? `Ventaja casa ${c.feePct}%`
                                      : `Comisión ${c.feePct}%`}
                                </div>
                              </div>
                              <div className="shrink-0 text-right">
                                <div className="font-extrabold text-emerald-700 tabular-nums">
                                  +{formatMoney(c.feeCents)}
                                </div>
                                <div className="text-[10px] text-[rgba(28,28,32,0.62)] tabular-nums">
                                  +{formatCreditsLabel(c.feeCents)}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

            {/* PROMOTER SETTINGS VIEW */}
            {tab === 'config' && (
              <form
                onSubmit={handleSavePromoter}
                className="space-y-3 rounded-[24px] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-2xl"
                style={{
                  background:
                    'linear-gradient(160deg, rgba(255,255,255,0.95), rgba(245,238,225,0.90))',
                  border: '1px solid rgba(255,255,255,0.75)',
                  color: 'rgba(18,18,22,0.95)',
                }}
              >
                <h3 className="text-sm font-bold">Promotor (Chat WhatsApp)</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold opacity-70">
                      Nombre del promotor
                    </label>
                    <input
                      value={cfgForm.promoterName}
                      onChange={(e) => setCfgForm({ ...cfgForm, promoterName: e.target.value })}
                      className="min-h-[40px] w-full rounded-[12px] px-3 text-xs font-semibold outline-none"
                      style={{
                        background: 'rgba(18,18,22,0.06)',
                        border: '1px solid rgba(18,18,22,0.12)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold opacity-70">
                      WhatsApp del promotor
                    </label>
                    <input
                      value={cfgForm.promoterPhone}
                      onChange={(e) => setCfgForm({ ...cfgForm, promoterPhone: e.target.value })}
                      className="min-h-[40px] w-full rounded-[12px] px-3 text-xs font-semibold outline-none"
                      style={{
                        background: 'rgba(18,18,22,0.06)',
                        border: '1px solid rgba(18,18,22,0.12)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold opacity-70">
                      Número Yape
                    </label>
                    <input
                      value={cfgForm.yapeNumber}
                      onChange={(e) => setCfgForm({ ...cfgForm, yapeNumber: e.target.value })}
                      className="min-h-[40px] w-full rounded-[12px] px-3 text-xs font-semibold outline-none"
                      style={{
                        background: 'rgba(18,18,22,0.06)',
                        border: '1px solid rgba(18,18,22,0.12)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold opacity-70">
                      Titular Yape
                    </label>
                    <input
                      value={cfgForm.yapeHolder}
                      onChange={(e) => setCfgForm({ ...cfgForm, yapeHolder: e.target.value })}
                      className="min-h-[40px] w-full rounded-[12px] px-3 text-xs font-semibold outline-none"
                      style={{
                        background: 'rgba(18,18,22,0.06)',
                        border: '1px solid rgba(18,18,22,0.12)',
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold opacity-70">
                    Mensaje de la burbuja de chat
                  </label>
                  <textarea
                    rows={2}
                    value={cfgForm.welcomeMessage}
                    onChange={(e) => setCfgForm({ ...cfgForm, welcomeMessage: e.target.value })}
                    className="w-full rounded-[12px] p-3 text-xs outline-none"
                    style={{
                      background: 'rgba(18,18,22,0.06)',
                      border: '1px solid rgba(18,18,22,0.12)',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={opBusy}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-[14px] text-xs font-bold text-[#faf6ee] cursor-pointer"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(16,16,20,0.96), rgba(46,43,39,0.94))',
                  }}
                >
                  Guardar cambios del promotor
                </button>
              </form>
            )}
          </>
        )}
      </div>

      {/* Receipt Lightbox */}
      {zoomProof && (
        <div
          onClick={() => setZoomProof(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <img
            src={zoomProof}
            alt="Captura ampliada"
            className="max-h-[85vh] max-w-full rounded-2xl border border-white/20 object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
