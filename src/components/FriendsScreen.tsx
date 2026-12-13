import React, { useState } from 'react';
import { Check, Copy, Send, Trash2, UserPlus, Users } from 'lucide-react';
import { FriendInviteTarget, UserAccount } from '../types';

interface FriendsScreenProps {
  username: string;
  user: UserAccount;
  allUsers: Record<string, UserAccount>;
  onAddFriend: (query: string) => { ok: boolean; msg: string };
  onRemoveFriend: (friendUsername: string) => void;
  onInviteFriend: (friend: FriendInviteTarget) => void;
  onCopyId: (id: string) => void;
}

export const FriendsScreen: React.FC<FriendsScreenProps> = ({
  username,
  user,
  allUsers,
  onAddFriend,
  onRemoveFriend,
  onInviteFriend,
  onCopyId,
}) => {
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyId(user.playerId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const res = onAddFriend(query.trim());
    setFeedback(res);
    if (res.ok) setQuery('');
  };

  const friendsList = user.friends
    .map((fname) => {
      const acc = allUsers[fname];
      if (!acc) return null;
      return { username: fname, acc };
    })
    .filter((x): x is { username: string; acc: UserAccount } => x !== null);

  const suggestedPlayers = Object.entries(allUsers)
    .filter(([fname]) => fname !== username && !user.friends.includes(fname))
    .slice(0, 6);

  return (
    <div className="space-y-3">
      {/* Compact Header with Copy ID + Toggleable + Add Button */}
      <div className="flex items-center justify-between gap-2 rounded-[20px] border-2 border-[#ffd166]/60 bg-gradient-to-br from-[#2a1d04]/90 via-[#0d3b26]/95 to-[#062216]/95 p-3.5 shadow-xl">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-2 rounded-xl border border-[#ffd166]/60 bg-black/35 px-3 py-1.5 text-left transition-transform active:scale-95 cursor-pointer"
        >
          <Users className="h-4 w-4 text-[#ffd166]" />
          <span className="font-mono text-xs font-extrabold tracking-wide text-[#ffd166] sm:text-sm">
            {user.playerId}
          </span>
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#5ee69a]" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#bfe0cd]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-all cursor-pointer ${
            showAddForm
              ? 'border border-[#ffd166] bg-[#ffd166]/20 text-[#ffd166]'
              : 'bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] text-[#3a2600] shadow-[0_3px_0_#9a6b10] active:translate-y-0.5'
          }`}
        >
          <UserPlus className="h-4 w-4" />
          <span>{showAddForm ? 'Cerrar' : '+ ID'}</span>
        </button>
      </div>

      {/* Add Friend Form (revealed after tapping + ID) */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-[18px] border border-[#ffd166]/40 bg-white/[0.08] p-3 backdrop-blur-sm"
        >
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setFeedback(null);
              }}
              placeholder="ID (LC-...) o usuario"
              className="min-h-[40px] flex-1 rounded-xl border border-white/15 bg-black/30 px-3 text-xs text-white outline-none focus:border-[#ffd166]"
            />
            <button
              type="submit"
              aria-label="Agregar amigo"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffe08a] to-[#d99b1e] px-3.5 text-xs font-extrabold text-[#3a2600] shadow-[0_3px_0_#9a6b10] active:translate-y-0.5 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>
          {feedback && (
            <p
              className={`mt-1.5 text-[11px] font-semibold ${
                feedback.ok ? 'text-[#5ee69a]' : 'text-[#ff8a8a]'
              }`}
            >
              {feedback.msg}
            </p>
          )}
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Friends List */}
        <div className="rounded-[18px] border border-white/15 bg-white/[0.08] p-3.5 backdrop-blur-sm">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#ffd166]">
            <Users className="h-3.5 w-3.5" />
            <span>Amigos ({friendsList.length})</span>
          </h3>

          {friendsList.length === 0 ? (
            <div className="py-6 text-center text-[11px] text-[#bfe0cd]">
              Sin amigos aún. Toca <b>+ ID</b> arriba.
            </div>
          ) : (
            <div className="mt-2 divide-y divide-white/10">
              {friendsList.map(({ username: fname, acc }) => (
                <div key={fname} className="flex items-center gap-2 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd166] to-[#b8760b] text-xs font-extrabold text-[#2a1b00]">
                    {fname.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-white">{fname}</div>
                    <div className="flex items-center gap-1.5 text-[10px] text-[#bfe0cd]">
                      <span className="font-mono font-semibold text-[#ffd166]">{acc.playerId}</span>
                      <span>· {acc.wins}🏆</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInviteFriend({ username: fname, playerId: acc.playerId })}
                    aria-label={`Invitar a ${fname}`}
                    title="Invitar a mesa"
                    className="inline-flex h-8 items-center gap-1 rounded-xl bg-gradient-to-b from-[#1d7a4a] to-[#0f5132] px-2.5 text-[11px] font-bold text-white shadow-[0_2px_0_#0a3a23] active:translate-y-0.5 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFriend(fname)}
                    aria-label={`Quitar a ${fname}`}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#ff8a8a] hover:bg-white/15 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Suggested Players */}
        <div className="rounded-[18px] border border-white/15 bg-white/[0.08] p-3.5 backdrop-blur-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#bfe0cd]">
            Jugadores
          </h3>
          <div className="mt-2 divide-y divide-white/10">
            {suggestedPlayers.length === 0 ? (
              <div className="py-6 text-center text-[11px] text-[#bfe0cd]">
                Todos agregados.
              </div>
            ) : (
              suggestedPlayers.map(([fname, acc]) => (
                <div key={fname} className="flex items-center gap-2 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white">
                    {fname.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-white">{fname}</div>
                    <div className="flex items-center gap-1.5 text-[10px] text-[#bfe0cd]">
                      <span className="font-mono text-[#ffd166]">{acc.playerId}</span>
                      <span>· {acc.wins}🏆</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onAddFriend(acc.playerId);
                      setFeedback(res);
                    }}
                    aria-label={`Agregar a ${fname}`}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#ffd166]/50 bg-[#ffd166]/15 px-2.5 text-[11px] font-bold text-[#ffd166] hover:bg-[#ffd166]/25 cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
