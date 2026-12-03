import type { Locale } from "./types";
import type { ReceiptIdentity } from "./receipts";

export const defaultOfficeHours = { officeHoursEn: "", officeHoursKm: "" };
export function pickupDirections(address: string) {
  const query = address.trim();
  return query
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    : undefined;
}
export type OfficeHours = typeof defaultOfficeHours;
export type StoreDetails = ReceiptIdentity & OfficeHours;
export type PickupContact = {
  address: string;
  phone: string;
  hours: Record<Locale, string>;
};
export function withOfficeHours(
  details: ReceiptIdentity & Partial<OfficeHours>,
): StoreDetails {
  return { ...defaultOfficeHours, ...details };
}
export function pickupContact(details: StoreDetails): PickupContact {
  return {
    address: details.address,
    phone: details.phone,
    hours: { en: details.officeHoursEn, km: details.officeHoursKm },
  };
}
export function pickupAddress(contact: PickupContact, locale: Locale) {
  return (
    contact.address ||
    (locale === "en"
      ? "Contact the shop for the pickup address."
      : "សូមទាក់ទងហាងសម្រាប់អាសយដ្ឋានមកយក។")
  );
}
export function pickupPhoneHref(phone: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  return digits.length >= 5 && digits.length <= 20
    ? `tel:${phone.trim().startsWith("+") ? "+" : ""}${digits}`
    : null;
}
