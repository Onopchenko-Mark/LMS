// Input format: YYYY-MM-DDTHH:mm:ss.sssZ
// Output format: YYYY-MM-DD
export function convertTime(time: string) {
  return time.split("T")[0];
}
