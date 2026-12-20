"use client";
import { ChevronLeft, ChevronRight, Wrench, Info } from "lucide-react";
import { addDays, calculateNights, formatDate, getTodayDateStr, toDateKey } from "./data";

export function CalendarView({
  currentDate,
  onNavigateMonth,
  onToday,
  reservations,
  maintenance,
  draftDates,
  onSelectDate,
  onSelectReservation,
}) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleString("default", { month: "long" });
  const todayStr = getTodayDateStr();

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const totalDays = lastDayOfMonth.getDate();

  // Mon = column 0, Sun = column 6
  const firstDayCol = (firstDayOfMonth.getDay() + 6) % 7;

  const prevMonthLastDay = new Date(year, month, 0).getDate();
  const prevDays = [];
  for (let i = firstDayCol - 1; i >= 0; i--) {
    prevDays.push({
      day: prevMonthLastDay - i,
      month: month - 1,
      year: month === 0 ? year - 1 : year,
      isCurrentMonth: false,
    });
  }

  const currentMonthDays = [];
  for (let d = 1; d <= totalDays; d++) {
    currentMonthDays.push({
      day: d,
      month,
      year,
      isCurrentMonth: true,
    });
  }

  const remaining = (7 - ((prevDays.length + currentMonthDays.length) % 7)) % 7;
  const nextDays = [];
  for (let d = 1; d <= remaining; d++) {
    nextDays.push({
      day: d,
      month: month + 1,
      year: month === 11 ? year + 1 : year,
      isCurrentMonth: false,
    });
  }

  const allCalendarDays = [...prevDays, ...currentMonthDays, ...nextDays];

  const weeks = [];
  for (let i = 0; i < allCalendarDays.length; i += 7) {
    weeks.push(allCalendarDays.slice(i, i + 7));
  }

  const toDateStr = (y, m, d) => toDateKey(new Date(y, m, d));

  const statusColors = {
    CHECKED_IN: "bg-[#e2f1f8] border-l-4 border-[#0284c7] text-[#0369a1]",
    CONFIRMED: "bg-[#e6f4ea] border-l-4 border-[#16a34a] text-[#15803d]",
    CHECKED_OUT: "bg-slate-100 border-l-4 border-slate-400 text-slate-600",
    CANCELLED: "bg-[#fde8e8] border-l-4 border-[#ef4444] text-[#b91c1c]",
    NO_SHOW: "bg-rose-50 border-l-4 border-rose-400 text-rose-700",
    PENDING: "bg-[#fef3c7] border-l-4 border-[#f59e0b] text-[#b45309]",
  };

  const isDraftCheckIn = (dateStr) => draftDates?.checkIn === dateStr;
  const isDraftCheckOut = (dateStr) => draftDates?.checkOut === dateStr;

  function computeSpan(startStr, endExclusiveStr, week) {
    let startCol = 0;
    let endCol = 6;
    const weekKeys = week.map((w) => toDateStr(w.year, w.month, w.day));

    const startIdx = weekKeys.indexOf(startStr);
    if (startIdx !== -1) startCol = startIdx;

    const lastNightStr = addDays(endExclusiveStr, -1);
    const endIdx = weekKeys.indexOf(lastNightStr);
    if (endIdx !== -1) endCol = endIdx;

    const colSpan = Math.max(1, endCol - startCol + 1);
    return {
      left: `calc(${(startCol / 7) * 100}% + 2px)`,
      width: `calc(${(colSpan / 7) * 100}% - 4px)`,
    };
  }

  return (
    <div className="flex flex-col rounded-2xl border border-line bg-white shadow-sm">
      {/* Calendar Top Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div className="flex items-center gap-2">
          <span className="text-xl font-extrabold text-ink">
            {monthName} {year}
          </span>
          <div className="flex items-center gap-1 pl-2">
            <button
              type="button"
              onClick={() => onNavigateMonth(-1)}
              aria-label="Previous month"
              className="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:bg-surface hover:text-ink"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => onNavigateMonth(1)}
              aria-label="Next month"
              className="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:bg-surface hover:text-ink"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-amber-500 bg-amber-100" />
            Pending
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-emerald-500 bg-emerald-100" />
            Confirmed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-sky-500 bg-sky-100" />
            Checked-in
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-slate-400 bg-slate-100" />
            Checked-out
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-rose-500 bg-rose-100" />
            Cancelled / No-show
          </span>
          <span className="flex items-center gap-1.5">
            <Wrench size={12} className="text-slate-600" />
            Maintenance
          </span>
        </div>

        <button
          type="button"
          onClick={onToday}
          className="rounded-xl border border-line px-3.5 py-1.5 text-xs font-bold text-ink transition hover:bg-surface"
        >
          Today
        </button>
      </div>

      {/* Calendar Grid Container */}
      <div className="w-full overflow-x-auto">
        <div className="min-w-[700px]">
          <div className="grid grid-cols-7 border-b border-line bg-surface text-center text-xs font-bold text-muted">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="py-2.5">
                {d}
              </div>
            ))}
          </div>

          <div className="divide-y divide-line">
            {weeks.map((week, weekIdx) => {
              const weekStartStr = toDateStr(week[0].year, week[0].month, week[0].day);
              const weekEndExclusiveStr = addDays(toDateStr(week[6].year, week[6].month, week[6].day), 1);

              const activeStaysInWeek = reservations.filter(
                (r) => r.checkInDate < weekEndExclusiveStr && r.checkOutDate > weekStartStr
              );

              const maintenanceInWeek = maintenance.filter(
                (m) => m.startDate < weekEndExclusiveStr && m.endDate > weekStartStr
              );

              return (
                <div key={weekIdx} className="relative min-h-[112px] select-none">
                  <div className="grid grid-cols-7 divide-x divide-line">
                    {week.map((dObj, dayIdx) => {
                      const dateStr = toDateStr(dObj.year, dObj.month, dObj.day);
                      const draftIn = isDraftCheckIn(dateStr);
                      const draftOut = isDraftCheckOut(dateStr);
                      const today = dateStr === todayStr;

                      return (
                        <div
                          key={dayIdx}
                          onClick={() => onSelectDate(dateStr)}
                          className={`group relative h-28 cursor-pointer p-2 transition hover:bg-surface/60 ${
                            !dObj.isCurrentMonth ? "bg-surface/30 text-muted/50" : "text-ink"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            {draftIn || draftOut ? (
                              <span className="grid size-6 place-items-center rounded-full bg-[#0b4f5c] text-xs font-bold text-white shadow-sm">
                                {dObj.day}
                              </span>
                            ) : today ? (
                              <span className="grid size-6 place-items-center rounded-full border-2 border-brand text-xs font-bold text-brand">
                                {dObj.day}
                              </span>
                            ) : (
                              <span className="text-xs font-semibold">{dObj.day}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Overlaid Event Bars */}
                  <div className="pointer-events-none absolute inset-x-0 top-8 flex flex-col gap-1.5 px-1">
                    {activeStaysInWeek.map((r) => {
                      const span = computeSpan(r.checkInDate, r.checkOutDate, week);
                      return (
                        <div
                          key={r.id}
                          style={span}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectReservation(r);
                          }}
                          className={`pointer-events-auto relative flex h-7 cursor-pointer items-center justify-between rounded-lg px-2 text-xs font-semibold shadow-xs transition hover:opacity-95 ${
                            statusColors[r.status] || "bg-slate-100 text-slate-800"
                          }`}
                        >
                          <span className="truncate pr-1">{r.guestName || "Guest"}</span>
                          <span className="hidden shrink-0 px-1 font-normal opacity-75 sm:inline">
                            {r.packageName}
                          </span>
                          <span className="shrink-0 pl-1 font-mono text-[11px] font-bold">
                            {r.reference}
                          </span>
                        </div>
                      );
                    })}

                    {maintenanceInWeek.map((m) => {
                      const span = computeSpan(m.startDate, m.endDate, week);
                      return (
                        <div
                          key={m.id}
                          style={span}
                          className="pointer-events-auto relative flex h-7 items-center gap-1.5 rounded-lg border-l-4 border-slate-500 bg-[#eef2f6] px-2 text-xs font-semibold text-slate-700 shadow-xs"
                        >
                          <Wrench size={13} className="shrink-0 text-slate-600" />
                          <span className="truncate">
                            {m.reference} · {m.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Calendar Bottom Legend & Draft Info Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-6 py-3 text-xs text-muted">
        <div>Bars cover nights; check-out dates are excluded. Click dates to start a reservation.</div>
        {draftDates?.checkIn && draftDates?.checkOut && (
          <div className="flex items-center gap-1.5 font-semibold text-ink">
            <span className="size-2 rounded-full bg-brand" />
            <span>
              Draft · {formatDate(draftDates.checkIn)} – {formatDate(draftDates.checkOut)} ·{" "}
              {calculateNights(draftDates.checkIn, draftDates.checkOut)} nights
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-line bg-surface/70 px-6 py-3 text-xs text-muted">
        <Info size={15} className="shrink-0 text-brand" />
        <span>
          One private cabana. Active stays and maintenance block availability; cancelled, checked-out, and no-show bookings do not.
        </span>
      </div>
    </div>
  );
}
