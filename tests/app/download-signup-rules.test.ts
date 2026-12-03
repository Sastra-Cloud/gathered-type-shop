import { it, expect } from "vitest";
import {
  DOWNLOAD_ACCESS_DAYS,
  downloadAccessValid,
  signupContact,
  signupGated,
  signupPhone,
} from "../../src/domain/download-signups";

it("normalizes phones exactly like the Ghost companion so every signup syncs", () => {
  for (const [input, stored] of [
    ["012 345 678", "+85512345678"],
    ["០១២ ៣៤៥ ៦៧៨", "+85512345678"],
    ["097-123-4567", "+855971234567"],
    ["855 12 345 678", "+85512345678"],
    ["+855 (12) 345.678", "+85512345678"],
    ["+1 415 555 0100", "+14155550100"],
  ])
    expect(signupPhone(input)).toBe(stored);
  // Without a leading 0 or +country code a number is ambiguous, as in the companion.
  for (const input of [
    "12345678",
    "4155550100",
    "0123",
    "+0123456789",
    "012345678x",
    "phone",
    "+1234567890123456",
  ])
    expect(signupPhone(input)).toBeNull();
});

it("requires a name and a phone, an email or both", () => {
  expect(signupContact({ name: " ", phone: "012345678" })).toEqual({
    problem: "name",
  });
  expect(signupContact({ name: "Dara", phone: " ", email: "" })).toEqual({
    problem: "contact",
  });
  expect(signupContact({ name: "Dara", phone: "12345" })).toEqual({
    problem: "phone",
  });
  expect(signupContact({ name: "Dara", email: "dara@" })).toEqual({
    problem: "email",
  });
  // A bad phone is reported even when a valid email is also given.
  expect(
    signupContact({ name: "Dara", phone: "123", email: "d@example.com" }),
  ).toEqual({ problem: "phone" });
  expect(
    signupContact({ name: "  Sok   Dara ", phone: "012 345 678" }),
  ).toEqual({ contact: { name: "Sok Dara", phone: "+85512345678", email: "" } });
  expect(
    signupContact({ name: "Dara", email: " Dara@Example.COM " }),
  ).toEqual({ contact: { name: "Dara", phone: "", email: "dara@example.com" } });
  expect(signupContact({ name: "x".repeat(192), phone: "012345678" })).toEqual(
    { problem: "name" },
  );
  expect(
    signupContact({ name: "Dara", email: "a".repeat(180) + "@example.com" }),
  ).toEqual({ problem: "email" });
  expect(signupContact({ name: 7, phone: ["012345678"] })).toEqual({
    problem: "name",
  });
});

it("asks before full books, audio and unconfirmed downloads, never samples", () => {
  expect(signupGated({ kind: "full" })).toBe(true);
  expect(signupGated({ kind: "download" })).toBe(true);
  expect(signupGated({ kind: "supplement" })).toBe(true);
  expect(signupGated({ kind: "sample" })).toBe(false);
});

it("remembers a device's signup for a year and rejects damaged storage", () => {
  const now = Date.UTC(2026, 9, 30);
  const day = 86_400_000;
  expect(downloadAccessValid(JSON.stringify({ at: now - day }), now)).toBe(
    true,
  );
  expect(
    downloadAccessValid(
      JSON.stringify({ at: now - DOWNLOAD_ACCESS_DAYS * day }),
      now,
    ),
  ).toBe(false);
  expect(downloadAccessValid(JSON.stringify({ at: now + day }), now)).toBe(
    false,
  );
  for (const stored of [null, "", "{", "true", '{"at":"soon"}', "[]"])
    expect(downloadAccessValid(stored, now)).toBe(false);
});
