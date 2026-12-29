const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const asDate = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00.000Z`);

export function formatDay(iso: string): string {
  return dayFormat.format(asDate(iso));
}

/** `5 Jan – 8 Jan 2027`, or a single day when both ends are the same. */
export function formatDateRange(start: string, end: string): string {
  if (start === end) return formatDay(start);
  return `${shortDayFormat.format(asDate(start))} – ${formatDay(end)}`;
}

/** `5 Jan, 14:32`. Shown in the viewer's own timezone unless one is given (tests pass UTC). */
export function formatDateTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function formatPrice(amount: number): string {
  return `${Number.isInteger(amount) ? amount : amount.toFixed(2)} ₾`;
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** `3 years`, `5 months`, or null when there is no birth date. */
export function ageLabel(
  birthDate: string | null,
  now = new Date(),
): string | null {
  if (!birthDate) return null;
  const born = asDate(birthDate);
  let months =
    (now.getUTCFullYear() - born.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - born.getUTCMonth());
  if (now.getUTCDate() < born.getUTCDate()) months -= 1;
  if (months < 0) return null;
  if (months < 12) return plural(months, "month");
  return plural(Math.floor(months / 12), "year");
}

/** `Maine Coon · 2 years · Female`, skipping whatever is unknown. */
export function catDetails(cat: {
  breed: string | null;
  birthDate: string | null;
  sex: "MALE" | "FEMALE" | null;
}): string {
  return [
    cat.breed,
    ageLabel(cat.birthDate),
    cat.sex === "MALE" ? "Male" : cat.sex === "FEMALE" ? "Female" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
