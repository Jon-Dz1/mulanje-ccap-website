export function isValidMalawiPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return /^[\d\s()+-]+$/.test(value) && digits.length === 10 && digits.startsWith("0");
}

function nationalDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("265") ? `0${digits.slice(3)}` : digits;
}

export function formatMalawiPhone(value: string) {
  const digits = nationalDigits(value);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 10), digits.slice(10)]
    .filter(Boolean)
    .join(" ");
}

export function malawiPhoneCallHref(value: string) {
  const digits = nationalDigits(value);
  return digits.length === 10 && digits.startsWith("0") ? `+265${digits.slice(1)}` : null;
}

export function malawiWhatsAppNumber(value: string) {
  const phone = malawiPhoneCallHref(value);
  return phone ? phone.replace(/\D/g, "") : null;
}
