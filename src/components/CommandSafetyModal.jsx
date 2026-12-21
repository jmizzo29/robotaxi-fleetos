function classifyCommand(command = '', priority = 'NORMAL') {
  const text = `${command} ${priority}`.toLowerCase();

  if (text.includes('wake') || text.includes('tesla') || text.includes('charge') || text.includes('dispatch')) {
    return {
      level: 'Tesla Dependent',
      tone: 'border-amber-400/30 bg-amber-400/10 text-amber-100',
      detail: 'This may depend on Tesla API support, vehicle state, permissions, or future autonomous capabilities.',
    };
  }

  if (text.includes('critical') || text.includes('high') || text.includes('review')) {
    return {
      level: 'Operator Review',
      tone: 'border-violet-400/30 bg-violet-400/10 text-violet-100',
      detail: 'This creates an audited workflow item for the operator or AI layer to evaluate.',
    };
  }

  return {
    level: 'Safe Queue',
    tone: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100',
    detail: 'This queues a non-destructive workflow item and records it in OwnerFleet memory.',
  };
}

export default function CommandSafetyModal({ pendingCommand, onCancel, onConfirm, confirming = false }) {
  if (!pendingCommand) return null;

  const risk = classifyCommand(pendingCommand.command, pendingCommand.priority);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
      <section className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-slate-950 shadow-2xl shadow-black/50">
        <div className="border-b border-white/10 p-5">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.22em] text-sky-300">COMMAND SAFETY</p>
          <h2 className="text-2xl font-black tracking-tight text-white">Confirm this action</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            This will be queued and audited. Direct Tesla charging commands stay blocked until virtual-key pairing is added.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <div className={`rounded-lg border p-4 ${risk.tone}`}>
            <p className="text-[11px] font-black uppercase tracking-[0.16em]">{risk.level}</p>
            <p className="mt-2 text-sm leading-6">{risk.detail}</p>
          </div>

          <div className="rounded-lg border border-white/10 bg-white/5 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Command
            </p>
            <p className="mt-2 text-sm font-bold leading-6 text-slate-100">{pendingCommand.command}</p>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              Priority: {pendingCommand.priority || 'NORMAL'}
            </p>
            {pendingCommand.error && (
              <p className="mt-3 text-sm font-medium text-rose-300">{pendingCommand.error}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-white/10 p-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={confirming}
            className="rounded-2xl border border-white/10 bg-white/5 py-4 text-base font-black text-slate-200 active:bg-white/10 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 py-4 text-base font-black text-emerald-100 active:bg-emerald-400/20 disabled:opacity-60"
          >
            {confirming ? 'Sending…' : pendingCommand.teslaAction ? 'Confirm' : 'Confirm &amp; Queue'}
          </button>
        </div>
      </section>
    </div>
  );
}
