export function toDatePickerValue(value: Date | string | null | undefined) {
  if (!value) return "";

  if (typeof value === "string") {
    const datePart = value.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
    if (datePart && isValidDatePickerValue(datePart)) return datePart;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? "" : formatLocalDate(parsed);
  }

  return Number.isNaN(value.getTime()) ? "" : formatLocalDate(value);
}

export function fromDatePickerValue(value: string) {
  if (!isValidDatePickerValue(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDatePickerValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}
