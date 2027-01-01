"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { holidayAlerts, type Holiday } from "@/lib/holidays";
import { isRaining, serraWarning, useWeather } from "@/lib/weather";
import { FiMoon, FiSun, FiSunrise, FiThermometer } from "react-icons/fi";
import { routes } from "@/lib/routes";
import { cities, routeCities } from "@/lib/line";
import ReportModal, { type Report } from "./ReportModal";
import ShareTrip from "./ShareTrip";
import TripTracker from "./TripTracker";
import { countdown, formatCountdown, getNow, nextDeparture, runsToday, toHHMM, toMinutes, type Now } from "@/lib/time";

const BusMap = dynamic(() => import("./BusMap"), {
  ssr: false,
  loading: () => <div className="h-80 rounded-xl bg-card sm:h-105" />,
});

const sectionTitle =
  "mt-10 mb-6 text-center text-[1.6rem] font-bold text-ink after:mx-auto after:mt-2.5 after:block after:h-1 after:w-12 after:rounded after:bg-mint after:content-['']";

const HOT_ABOVE = 33;

const periods = [
  { label: "Manhã", Icon: FiSunrise, from: 0, to: 12 * 60 },
  { label: "Tarde", Icon: FiSun, from: 12 * 60, to: 18 * 60 },
  { label: "Noite", Icon: FiMoon, from: 18 * 60, to: 24 * 60 },
];

function HeatAlert({ temp }: { temp: number }) {
  return (
    <div
      className="flex items-start gap-3.5 rounded-xl border border-l-[6px] border-red-300 border-l-red-500 bg-gradient-to-r from-red-50 to-orange-50 px-4.5 py-4 shadow-[0_4px_14px_rgba(239,68,68,.15)] dark:border-red-900 dark:border-l-red-500 dark:from-red-950 dark:to-orange-950"
      role="alert"
    >
      <div className="grid size-11 flex-none place-items-center rounded-full bg-red-500 text-2xl text-white" aria-hidden="true">
        <FiThermometer className="motion-safe:animate-pulse" />
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <span className="rounded-full bg-red-500 px-2 py-0.5 text-[.68rem] font-bold tracking-[.08em] text-white uppercase">Calor</span>
          <strong className="text-[1.05rem] text-red-900 dark:text-red-200">Muito quente: {Math.round(temp)}°C</strong>
        </div>
        <p className="mt-1 text-[.88rem] text-red-800 dark:text-red-300">
          Cuidado com o calor: beba bastante água, evite ficar muito tempo no sol à espera do ônibus e redobre a atenção com
          crianças, idosos e pessoas com problemas de saúde.
        </p>
      </div>
    </div>
  );
}

function RainAlert({ reason }: { reason: string }) {
  return (
    <div
      className="flex items-start gap-3.5 rounded-xl border border-l-[6px] border-cyan-300 border-l-cyan-600 bg-gradient-to-r from-cyan-50 to-sky-50 px-4.5 py-4 shadow-[0_4px_14px_rgba(8,145,178,.15)] dark:border-cyan-900 dark:border-l-cyan-500 dark:from-cyan-950 dark:to-sky-950"
      role="alert"
    >
      <div className="grid size-11 flex-none place-items-center rounded-full bg-cyan-600 text-2xl text-white" aria-hidden="true">
        🌧️
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-[.68rem] font-bold tracking-[.08em] text-white uppercase">Serra</span>
          <strong className="text-[1.05rem] text-cyan-900 dark:text-cyan-200">{reason}</strong>
        </div>
        <p className="mt-1 text-[.88rem] text-cyan-800 dark:text-cyan-300">
          Chuva deixa a CE-065 mais lenta em Pacoti e Guaramiranga. A Topic pode atrasar nesses trechos.
        </p>
      </div>
    </div>
  );
}

const formatShift = (min: number) => {
  const h = Math.floor(Math.abs(min) / 60);
  const m = Math.abs(min) % 60;
  return [h && `${h}h`, m && `${m} min`].filter(Boolean).join(" ");
};

function HolidayAlert({ when, holiday, startsIn }: { when: "Hoje" | "Amanhã"; holiday: Holiday; startsIn?: string }) {
  return (
    <div
      className="flex items-start gap-3.5 rounded-xl border border-l-[6px] border-al-line border-l-amber-500 bg-gradient-to-r from-al-bg1 to-al-bg2 px-4.5 py-4 shadow-[0_4px_14px_rgba(245,158,11,.15)]"
      role="alert"
    >
      <div className="grid size-11 flex-none place-items-center rounded-full bg-amber-500 text-white motion-safe:animate-pulse" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[.68rem] font-bold tracking-[.08em] text-[#1c1100] uppercase">
            {when}
          </span>
          <strong className="text-[1.05rem] text-al-title">
            {holiday.city ? `Feriado em ${holiday.city}` : "Feriado"}: {holiday.name}
          </strong>
        </div>
        <p className="mt-1 text-[.88rem] text-al-text">
          {holiday.city
            ? `Feriado municipal: os horários de ${holiday.city} podem ser alterados.`
            : holiday.optional
            ? "Ponto facultativo: os horários podem ser alterados."
            : "Pode haver mudança nos horários ou ônibus sem circular."}{" "}
          Os ônibus podem atrasar ou adiantar de alguns minutos até horas. Confirme com a empresa antes de sair.
        </p>
        {startsIn && <p className="mt-1 text-[.88rem] font-semibold tabular-nums text-al-title">O feriado começa em {startsIn}.</p>}
        {holiday.name === "Consciência Negra" && (
          <p className="mt-1 text-[.88rem] font-semibold text-al-title">
            ✊🏿 Dia da Consciência Negra: data de lembrar e honrar a luta e a resistência do povo negro!
          </p>
        )}
      </div>
    </div>
  );
}

export default function BusBoard() {
  const [now, setNow] = useState<Now | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const weatherData = useWeather();
  const weather = weatherData?.local ?? null;

  useEffect(() => {
    setNow(getNow());
    const id = setInterval(() => setNow(getNow()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) return <p className="text-center text-muted">Carregando horários…</p>;

  const clock = `${String(Math.floor(now.minutes / 60)).padStart(2, "0")}:${String(now.minutes % 60).padStart(2, "0")}`;

  const { today, tomorrow, shiftToday, shiftTomorrow } = holidayAlerts(now);
  const untilMidnight = 86400 - (now.minutes * 60 + now.seconds);
  const startsIn = formatCountdown({
    total: untilMidnight,
    h: Math.floor(untilMidnight / 3600),
    m: Math.floor((untilMidnight % 3600) / 60),
    s: untilMidnight % 60,
  });
  const serraAlert = weatherData ? serraWarning(weatherData.serra) : null;
  const cityOffset = city ? (cities.find((c) => c.name === city)?.offset ?? null) : null;
  const visible = routes.filter((r) => !city || routeCities(r.fromOffset, r.toOffset).includes(city));

  const statusItem = "flex flex-col gap-0.5 p-3 sm:px-5 sm:py-4 not-first:border-l not-first:border-line";
  const statusLabel = "text-[.72rem] tracking-[.08em] text-muted uppercase";
  const statusValue = "text-[1.1rem] font-bold tabular-nums sm:text-2xl";

  return (
    <>
      <div className="relative z-30 -mt-14 grid grid-cols-3 overflow-hidden rounded-xl bg-surface shadow-[0_10px_30px_var(--shadow)]">
        <div className={statusItem}>
          <span className={statusLabel}>Agora</span>
          <strong className={statusValue}>{clock}</strong>
        </div>
        <div className={statusItem}>
          <span className={statusLabel}>Hoje</span>
          <strong className={statusValue}>{now.isSunday ? "Domingo" : "Dia normal"}</strong>
        </div>
        <div className={statusItem}>
          <span className={statusLabel}>{weatherData?.located}</span>
          <strong className={`${statusValue} ${weather && weather.temp > HOT_ABOVE ? "text-red-500" : ""}`}>
            {weather ? `${Math.round(weather.temp)}°C` : "—"}
          </strong>
          {weather && <span className="text-[.7rem] text-muted">sensação {Math.round(weather.feels)}°C</span>}
          {weather && <span className="text-[.7rem] font-semibold text-accent">{isRaining(weather) ? "Chovendo agora" : "Sem chuva agora"}</span>}
        </div>
      </div>

      {((weather && weather.temp > HOT_ABOVE) || serraAlert || today.length > 0 || tomorrow.length > 0) && (
        <div className="mt-5 grid gap-3">
          {weather && weather.temp > HOT_ABOVE && <HeatAlert temp={weather.temp} />}
          {serraAlert && <RainAlert reason={serraAlert} />}
          {today.map((h) => <HolidayAlert key={h.name} when="Hoje" holiday={h} />)}
          {tomorrow.map((h) => <HolidayAlert key={h.name} when="Amanhã" holiday={h} startsIn={startsIn} />)}
        </div>
      )}

      <section className="mt-2 mb-5" id="mapa">
        <h2 className={sectionTitle}>Mapa da linha</h2>
        <TripTracker />
        <div className="relative">
          <BusMap />
          <div className="absolute top-3 right-3 z-500 flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[.78rem] font-semibold text-ink shadow-md">
            <i className="inline-block h-1.5 w-5 rounded-full bg-brand" />
            Trajeto pela CE-065
          </div>
        </div>
      </section>

      <h2 className={sectionTitle} id="horarios">
        Horários
      </h2>
      <div className="mb-6 rounded-xl border border-info-line bg-info-bg px-4.5 py-4 text-center text-info-text" role="note">
        <div className="flex items-center justify-center gap-2">
          <svg className="flex-none text-blue-500 motion-safe:animate-pulse" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          <b className="text-[1.05rem]">Atenção!</b>
        </div>
        <p className="mt-1 text-[.92rem]">Confira no grupo se horário informado está circulando.</p>
        <p className="mt-1 text-[.92rem]">Toque num horário para avisar se a Topic está atrasada ou não.</p>
      </div>
      <div className="-mt-2 mb-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Filtrar por cidade">
        {[null, ...cities.map((c) => c.name)].map((c) => (
          <button
            key={c ?? "todas"}
            onClick={() => setCity(c)}
            aria-pressed={city === c}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              city === c ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:border-brand"
            }`}
          >
            {c ?? "Todas"}
          </button>
        ))}
      </div>
      {shiftToday !== 0 && (
        <p className="mb-4 text-center text-sm font-semibold text-accent" role="status">
          Feriado hoje: horários {formatShift(shiftToday)} {shiftToday > 0 ? "mais tarde" : "mais cedo"}.
        </p>
      )}
      {visible.length === 0 && <p className="text-center text-muted">Nenhuma rota para esta cidade.</p>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
        {visible.map((r) => {
          const delta = cityOffset === null ? 0 : Math.abs(cityOffset - r.fromOffset);
          const shifted = (min: number) => r.departures.map((d) => ({ ...d, time: toHHMM(toMinutes(d.time) + min) }));
          const deps = shifted(delta + shiftToday);
          const tomorrowDeps = shifted(delta + shiftTomorrow);
          const next = nextDeparture(deps, now);
          const ref = next ?? tomorrowDeps[0];
          const index = next ? deps.indexOf(next) : 0;
          const origTime = toHHMM(toMinutes(r.departures[index].time) + (next ? shiftToday : shiftTomorrow));
          const dayHint = next ? "" : " (amanhã)";
          const cityLine =
            cityOffset === null
              ? null
              : delta === 0
                ? `Sai de ${city} às ${ref.time}${dayHint}`
                : `${cityOffset === r.toOffset ? "Chega em" : "Passa por"} ${city} por volta de ${ref.time}${dayHint} · sai de ${r.from} às ${origTime} (+${delta} min)`;
          const c = next && countdown(next, now);
          const soon = !!c && c.total <= 600;
          const notes = [...new Set(deps.flatMap((d) => d.note ?? []))];
          return (
            <div key={r.id} className="flex flex-col gap-2.5">
            <section className="flex flex-1 flex-col overflow-hidden rounded-xl bg-card shadow-[0_8px_24px_var(--shadow)]">
              <header className="flex items-center gap-2.5 bg-brand px-4.5 py-3.5 text-[.95rem] font-semibold text-white">
                <span className="max-w-[40%] flex-none leading-tight">{r.from}</span>
                <span className="track relative h-0.5 min-w-6 flex-1" aria-hidden="true" />
                <span className="max-w-[40%] flex-none leading-tight">{r.to}</span>
              </header>

              {cityLine && <p className="mx-4.5 mt-3 text-[.82rem] font-semibold text-accent">{cityLine}</p>}

              <div className={`mx-4.5 mt-4 mb-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 rounded-md p-3 ${soon ? "bg-soon-bg" : "bg-next-bg"}`}>
                {next && c ? (
                  <>
                    <span className="w-full text-[.7rem] tracking-[.08em] text-muted uppercase">Próximo ônibus</span>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <strong className={`text-[2rem] font-bold tabular-nums ${soon ? "text-soon" : "text-accent"}`}>{next.time}</strong>
                      <span className={`font-semibold tabular-nums ${soon ? "text-soon" : ""}`}>em {formatCountdown(c)}</span>
                    </div>
                    {next.note && <span className="w-full text-[.85rem] text-muted">{next.note}</span>}
                  </>
                ) : (
                  <>
                    <span className="w-full text-[.7rem] tracking-[.08em] text-muted uppercase">Sem mais saídas hoje</span>
                    <span className="font-semibold">
                      Primeira de amanhã: <b>{tomorrowDeps[0].time}</b>
                    </span>
                  </>
                )}
              </div>

              <h3 className="px-4.5 pb-2 text-[.7rem] tracking-[.08em] text-muted uppercase">Todos os horários</h3>
              <div className="grid gap-2.5 px-4.5 pb-3">
                {periods.map(({ label, Icon, from, to }) => {
                  const items = deps.filter((d) => toMinutes(d.time) >= from && toMinutes(d.time) < to);
                  if (items.length === 0) return null;
                  return (
                    <div key={label} className="grid grid-cols-[3.25rem_1fr] items-start gap-2">
                      <h4 className="flex flex-col items-center gap-0.5 pt-1.5 text-[.68rem] font-semibold text-muted">
                        <Icon className="text-base" aria-hidden="true" />
                        {label}
                      </h4>
                      <ul className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2">
                        {items.map((d) => {
                          const off = !runsToday(d, now.isSunday);
                          const past = !off && toMinutes(d.time) * 60 < now.minutes * 60 + now.seconds;
                          const isNext = next?.time === d.time;
                          return (
                            <li key={d.time}>
                              <button
                                onClick={() => setReport({ from: r.from, to: r.to, time: d.time, city })}
                                disabled={off}
                                className={`w-full rounded-lg border py-2 text-center text-[.95rem] font-bold tabular-nums transition enabled:cursor-pointer enabled:hover:border-brand enabled:active:scale-95 ${
                                  isNext
                                    ? "border-brand bg-brand text-white shadow-md"
                                    : off
                                      ? "border-transparent bg-line/40 text-muted line-through"
                                      : past
                                      ? "border-red-300 bg-red-50 text-red-700 line-through dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                                      : "border-line bg-surface"
                                }`}
                              >
                                {d.time}
                                {d.note && "*"}
                                {isNext && <span className="sr-only"> próximo ônibus</span>}
                                {off && <span className="sr-only"> não circula hoje</span>}
                                {past && <span className="sr-only"> já saiu</span>}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
              {notes.map((n) => (
                <p key={n} className="px-4.5 pb-2 text-[.75rem] text-muted">
                  * Sai da {n}
                </p>
              ))}
              {deps.some((d) => !runsToday(d, now.isSunday)) && (
                <p className="mt-auto border-t border-line px-4.5 py-2 text-[.72rem] text-muted">Cinza: não circula hoje</p>
              )}
            </section>
            <ShareTrip r={r} time={origTime} tomorrow={!next} />
            </div>
          );
        })}
      </div>
      {report && <ReportModal report={report} onClose={() => setReport(null)} />}
    </>
  );
}
