export function maskIMEI(imei: string): string {
  if (!imei || imei.length < 4) return "************";
  return "************" + imei.slice(-4);
}

export function maskPhone(phone: string): string {
  if (!phone || phone.length < 7) return "***";
  return phone.slice(0, 4) + "***" + phone.slice(-3);
}
