import { NextResponse } from "next/server";
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from "libphonenumber-js";
import type { CountryCode } from "libphonenumber-js";

type LeadPayload = {
  name?: unknown;
  phone?: unknown;
  country?: unknown;
  callingCode?: unknown;
};

const notificationEmail = "moiz67932@gmail.com";
const supportedCountries = getCountries();

export async function POST(request: Request) {
  let payload: LeadPayload;

  try {
    payload = (await request.json()) as LeadPayload;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
  const country =
    typeof payload.country === "string" ? (payload.country as CountryCode) : "US";

  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  if (!supportedCountries.includes(country)) {
    return NextResponse.json(
      { error: "Please select a valid country code." },
      { status: 400 },
    );
  }

  const parsedPhone = parsePhoneNumberFromString(phone, country);

  if (!parsedPhone?.isValid()) {
    return NextResponse.json(
      { error: "Please enter a valid business phone number." },
      { status: 400 },
    );
  }

  const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT;

  if (!formspreeEndpoint) {
    return NextResponse.json(
      {
        error:
          "Lead capture is not configured yet. Add FORMSPREE_ENDPOINT to your environment.",
      },
      { status: 503 },
    );
  }

  const response = await fetch(formspreeEndpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      phone: parsedPhone.number,
      national_phone_number: parsedPhone.nationalNumber,
      country,
      country_calling_code: `+${getCountryCallingCode(country)}`,
      notification_email: notificationEmail,
      source: "Portive LinkedIn company page landing page",
      _subject: "New Portive live demo lead",
    }),
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: "Lead could not be sent. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
