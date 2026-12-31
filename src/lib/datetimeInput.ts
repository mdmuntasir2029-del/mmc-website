/**
 * The value for an <input type="datetime-local">: "YYYY-MM-DDTHH:mm" in the
 * device's own time zone, the same zone `new Date(value)` reads it back in
 * when the form is saved.
 *
 * Slicing the stored ISO string instead ("2027-01-01T14:30:00+00:00" ->
 * "2027-01-01T14:30") gave the UTC clock time, so in Bangladesh an 8:30 PM
 * start showed as 2:30 PM, and saving the form unchanged moved it to 2:30 PM.
 */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
