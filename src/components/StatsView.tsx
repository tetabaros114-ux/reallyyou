import type { ChatStats, PersonStats } from "@/lib/whatsapp/stats";

const fmt = (n: number) => n.toLocaleString("ro-RO");
const MONTHS = ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "nov", "dec"];
const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;

export function displayName(name: string, owner: string) {
  return name === owner ? "Tu" : name.replace(/[^\p{L}\p{N}\s.-]/gu, "").trim() || name;
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-3">
      <div className="text-xl font-bold tracking-tight">{value}</div>
      <div className="text-xs text-mute mt-0.5">{label}</div>
    </div>
  );
}

function Compare({ label, a, b, fmtA, fmtB }: { label: string; a: number; b: number; fmtA?: string; fmtB?: string }) {
  const total = a + b || 1;
  return (
    <div className="my-3">
      <div className="flex justify-between text-[13px] mb-1">
        <span>{label}</span>
        <span className="text-mute tabular-nums">{fmtA ?? fmt(a)} vs {fmtB ?? fmt(b)}</span>
      </div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-line">
        <div style={{ width: `${(a / total) * 100}%` }} className="bg-coral" />
        <div style={{ width: `${(b / total) * 100}%` }} className="bg-lilac" />
      </div>
    </div>
  );
}

export function StatsView({ stats, owner }: { stats: ChatStats; owner: string }) {
  const me = stats.perPerson.find((p) => p.name === owner) ?? stats.perPerson[0];
  const others = stats.perPerson.filter((p) => p.name !== me.name);
  const other: PersonStats | undefined = others[0];
  const months = stats.monthly.map((m) => ({ month: m.month, mine: m.counts[me.name] ?? 0, total: Object.values(m.counts).reduce((x, y) => x + y, 0) }));
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const maxHour = Math.max(1, ...stats.hours);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        <Stat value={fmt(stats.totalMessages)} label={`mesaje în ${fmt(stats.days)} zile`} />
        <Stat value={`~${fmt(Math.round(stats.totalMessages / stats.days))}/zi`} label="în medie" />
        {stats.isGroup ? (
          <Stat value={String(stats.participants.length)} label="oameni activi" />
        ) : (
          <Stat value={`${me.medianReplyMin ?? "?"} min`} label="timpul tău median de răspuns" />
        )}
        {stats.blocks.length ? (
          <Stat value={String(stats.blocks.length)} label="blocări, toate de la tine" />
        ) : (
          <Stat value={`${stats.nightSharePct}%`} label="din mesaje, între 00 și 05" />
        )}
      </div>

      {!stats.isGroup && other && (
        <div className="notif p-4">
          <div className="flex gap-4 text-xs text-mute mb-1">
            <span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-coral mr-1.5 align-middle" />Tu</span>
            <span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-lilac mr-1.5 align-middle" />{displayName(other.name, owner)}</span>
          </div>
          <Compare label="Mesaje trimise" a={me.messages} b={other.messages} />
          <Compare label="Cine începe conversația" a={me.initiations} b={other.initiations} />
          <Compare label="Întrebări puse" a={me.questions} b={other.questions} />
          <Compare label="Rafale de 5+ mesaje" a={me.bursts} b={other.bursts} />
          {(me.callsStarted + other.callsStarted > 0) && <Compare label="Apeluri pornite" a={me.callsStarted} b={other.callsStarted} />}
          <Compare label="„Te iubesc”" a={me.keywords.te_iubesc} b={other.keywords.te_iubesc} />
          <Compare label="„Te rog”" a={me.keywords.te_rog} b={other.keywords.te_rog} />
          <Compare label="Răspunsuri seci („ok”, „.”)" a={me.keywords.ok_scurt} b={other.keywords.ok_scurt} />
        </div>
      )}

      {stats.isGroup && (
        <div className="notif p-4">
          <div className="text-sm font-semibold mb-2">Cine vorbește cel mai mult</div>
          {stats.perPerson.slice(0, 10).map((p) => (
            <div key={p.name} className="flex items-center gap-2 my-1.5 text-[13px]">
              <span className={`w-24 truncate ${p.name === owner ? "text-coral font-semibold" : ""}`}>{displayName(p.name, owner)}</span>
              <span className="flex-1 h-2.5 rounded-full bg-line overflow-hidden">
                <span className={`block h-full ${p.name === owner ? "bg-coral" : "bg-lilac/70"}`} style={{ width: `${(p.messages / stats.perPerson[0].messages) * 100}%` }} />
              </span>
              <span className="w-14 text-right text-mute tabular-nums">{fmt(p.messages)}</span>
            </div>
          ))}
        </div>
      )}

      {months.length > 1 && (
        <div className="notif p-4">
          <div className="text-sm font-semibold mb-3">Mesaje pe lună</div>
          <div className="flex items-end gap-1 h-28">
            {months.map((m) => (
              <div key={m.month} className="flex-1 flex flex-col justify-end h-full" title={`${monthLabel(m.month)}: ${fmt(m.total)}`}>
                <div className="bg-lilac/80 rounded-t" style={{ height: `${((m.total - m.mine) / maxMonth) * 100}%` }} />
                <div className="bg-coral" style={{ height: `${(m.mine / maxMonth) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-mute mt-1.5">
            <span>{monthLabel(months[0].month)}</span>
            <span>{monthLabel(months[months.length - 1].month)}</span>
          </div>
        </div>
      )}

      <div className="notif p-4">
        <div className="text-sm font-semibold mb-3">La ce oră vorbiți</div>
        <div className="flex items-end gap-[2px] h-16">
          {stats.hours.map((h, i) => (
            <div key={i} className={`flex-1 rounded-t ${i < 5 ? "bg-warn" : "bg-mute/40"}`} style={{ height: `${(h / maxHour) * 100}%` }} title={`${i}:00 · ${fmt(h)}`} />
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-mute mt-1.5"><span>00:00</span><span>12:00</span><span>23:00</span></div>
      </div>
    </div>
  );
}
