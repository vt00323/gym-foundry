import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Target } from "lucide-react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BottomSheet } from "./BottomSheet";
import { PillButton } from "./PillButton";
import { Stepper } from "./Stepper";
import { dayKey, fmtKg } from "@/lib/stats";
import type { BodyWeightRow } from "@/lib/types";
import { cn } from "@/lib/utils";

export function WeightCard({
  data,
  goal,
  onLog,
  saving,
}: {
  data: BodyWeightRow[];
  goal: number | null;
  onLog: (weight: number, date: string) => Promise<unknown>;
  saving: boolean;
}) {
  const [open, setOpen] = useState(false);
  const last = data[data.length - 1];
  const prev = data[data.length - 2];
  const [value, setValue] = useState<number>(last?.weight ?? 75);
  const [date, setDate] = useState(() => dayKey(new Date()));
  const delta = last && prev ? Math.round((last.weight - prev.weight) * 10) / 10 : null;
  const toGoal = last && goal ? Math.round((last.weight - goal) * 10) / 10 : null;
  const chart = data.slice(-60).map((d) => ({ d: d.measured_on, w: d.weight }));
  const ys = chart.map((c) => c.w).concat(goal ? [goal] : []);
  const min = ys.length ? Math.floor(Math.min(...ys) - 1) : 0;
  const max = ys.length ? Math.ceil(Math.max(...ys) + 1) : 100;

  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Peso corporal</h2>
        <button
          type="button"
          onClick={() => {
            setValue(last?.weight ?? 75);
            setDate(dayKey(new Date()));
            setOpen(true);
          }}
          className="flex items-center gap-1 text-sm font-bold text-primary"
        >
          <Plus className="h-4 w-4" /> Registrar
        </button>
      </div>
      {last ? (
        <>
          <div className="mt-2 flex items-end gap-2">
            <p className="tabular text-4xl font-extrabold tracking-tight">{fmtKg(last.weight)}</p>
            <span className="pb-1 text-lg font-bold text-muted-foreground">kg</span>
            {delta !== null && delta !== 0 && (
              <span className={cn("flex items-center pb-1.5 text-sm font-bold", delta < 0 ? "text-success" : "text-highlight")}>
                {delta < 0 ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
                {fmtKg(Math.abs(delta))}
              </span>
            )}
            <span className="ml-auto pb-1.5 text-xs text-muted-foreground">
              {new Date(last.measured_on + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" })}
            </span>
          </div>
          {goal && toGoal !== null && (
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-highlight">
              <Target className="h-4 w-4" /> Meta {fmtKg(goal)} kg ·{" "}
              {toGoal === 0 ? "meta atingida!" : toGoal > 0 ? `${fmtKg(toGoal)} kg para perder` : `${fmtKg(-toGoal)} kg para ganhar`}
            </p>
          )}
          {chart.length > 1 && (
            <div className="-mx-2 mt-4 h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
                  <defs>
                    <linearGradient id="bwFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="d"
                    tickFormatter={(d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={30}
                  />
                  <YAxis domain={[min, max]} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR")}
                    formatter={(v: number) => [`${fmtKg(v)} kg`, "Peso"]}
                  />
                  {goal && <ReferenceLine y={goal} stroke="var(--highlight)" strokeDasharray="6 4" strokeWidth={2} />}
                  <Area type="monotone" dataKey="w" stroke="var(--primary)" strokeWidth={2.5} fill="url(#bwFill)" dot={false} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Registre seu peso para ver a evolução no gráfico.</p>
      )}

      <BottomSheet open={open} onOpenChange={setOpen} title="Registrar peso">
        <div className="space-y-4 px-5 pb-8">
          <Stepper label="peso em kg" value={value} step={0.1} min={20} max={400} decimals suffix="kg" onChange={setValue} className="h-14" />
          <input
            type="date"
            value={date}
            max={dayKey(new Date())}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Data"
            className="h-12 w-full rounded-xl bg-input px-4 text-sm text-foreground outline-none"
          />
          <PillButton
            className="w-full"
            loading={saving}
            onClick={async () => {
              await onLog(value, date);
              setOpen(false);
            }}
          >
            Salvar
          </PillButton>
        </div>
      </BottomSheet>
    </section>
  );
}
