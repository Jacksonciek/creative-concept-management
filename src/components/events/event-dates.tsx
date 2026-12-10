import { getFormatter } from "next-intl/server";
import { EVENT_DATE_FORMAT, eventDate } from "@/lib/format";

export async function EventDates({ start, end }: { start: string; end: string }) {
  const format = await getFormatter();
  const text =
    start === end
      ? format.dateTime(eventDate(start), EVENT_DATE_FORMAT)
      : format.dateTimeRange(eventDate(start), eventDate(end), EVENT_DATE_FORMAT);
  return (
    <time dateTime={start === end ? start : `${start}/${end}`} className="tabular-nums">
      {text}
    </time>
  );
}
