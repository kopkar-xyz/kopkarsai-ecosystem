import React from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

export interface WeekDay {
  dateStr: string;
  dayName: string;
  dateNum: number;
  hasOrders?: boolean;
}

interface OrdersWeekCalendarProps {
  days: WeekDay[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  dateRangeLabel?: string;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  onToday?: () => void;
}

export const OrdersWeekCalendar: React.FC<OrdersWeekCalendarProps> = ({
  days,
  selectedDate,
  onSelectDate,
  dateRangeLabel = '23 – 29 Nov 2026',
  onPrevWeek,
  onNextWeek,
  onToday,
}) => {
  const selectedDay = days.find((d) => d.dateStr === selectedDate) ?? days[0];

  return (
    <section className="px-4 py-3 sm:px-5 border-t border-[#F0EBDC] flex flex-col xl:flex-row xl:items-center justify-between gap-3 select-none">
      {/* Left: Calendar Icon, Range + Selected Day, Today & Arrows */}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4" />
        </div>
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
          <span className="text-[14px] font-semibold text-[#18221D] tabular-nums">
            {dateRangeLabel}
          </span>
          {selectedDay && (
            <span className="text-[12px] text-[#7A867E]">
              · {selectedDay.dayName}, {selectedDay.dateNum} Nov
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 ml-1">
          <button
            type="button"
            onClick={onToday}
            className="px-3 py-1 rounded-xl bg-[#EAF4EE] hover:bg-[#DCECE2] border border-[#B7DFC7] text-[11.5px] font-medium text-[#165239] transition-colors cursor-pointer"
          >
            Hari ini
          </button>
          <button
            type="button"
            onClick={onPrevWeek}
            aria-label="Minggu sebelumnya"
            className="w-7 h-7 rounded-xl bg-white border border-[#EAE4D3] flex items-center justify-center text-[#526058] hover:bg-[#FAF7EE] cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            aria-label="Minggu berikutnya"
            className="w-7 h-7 rounded-xl bg-white border border-[#EAE4D3] flex items-center justify-center text-[#526058] hover:bg-[#FAF7EE] cursor-pointer transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Inline 7-Day Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 xl:pb-0">
        {days.map((day) => {
          const isSelected = selectedDate === day.dateStr;
          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onSelectDate(day.dateStr)}
              className={`h-8 px-3 rounded-xl border inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-[#165239] border-[#165239] text-white shadow-2xs'
                  : 'bg-[#FAF8F2] border-[#EAE4D3] text-[#18221D] hover:bg-[#F3EDE0]'
              }`}
            >
              <span
                className={`text-[11px] leading-none ${
                  isSelected ? 'text-white/80' : 'text-[#7A867E]'
                }`}
              >
                {day.dayName}
              </span>
              <span className="text-[13px] font-semibold leading-none tabular-nums">
                {day.dateNum}
              </span>
              {day.hasOrders && (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isSelected ? 'bg-[#F2C94C]' : 'bg-[#165239]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
