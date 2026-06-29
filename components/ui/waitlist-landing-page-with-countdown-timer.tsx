"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as FlagIcons from "country-flag-icons/react/1x1";
import {
  CheckCircle2,
  ChevronDown,
  Loader2,
  Phone,
  Search,
  User,
} from "lucide-react";
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from "libphonenumber-js";
import { GLSLHills } from "./glsl-hills";
import type { CountryCode } from "libphonenumber-js";
import type { ReactElement } from "react";

type SubmitState = "idle" | "submitting" | "success" | "error";
type FlagComponent = React.ComponentType<{
  className?: string;
  title?: string;
}>;

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function CountryFlag({
  className,
  country,
  title,
}: {
  className?: string;
  country: CountryCode;
  title?: string;
}) {
  const Flag = (FlagIcons as unknown as Record<string, FlagComponent>)[country];

  if (!Flag) {
    return (
      <span
        className={cn(
          "flex items-center justify-center rounded-full bg-[#f5f1eb] text-xs font-bold text-[#171717]",
          className,
        )}
      >
        {country}
      </span>
    );
  }

  return <Flag className={className} title={title ?? country} />;
}

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-[1.5rem] border border-white/12 bg-white/[0.07] px-5 text-sm text-white shadow-inner shadow-black/20 outline-none transition placeholder:text-white/38 focus:border-[#f4d7b8]/70 focus:bg-white/[0.1] focus:ring-4 focus:ring-[#f4d7b8]/10",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});

Input.displayName = "Input";

const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, ...props }, ref) => {
  return (
    <button
      className={cn(
        "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[1.5rem] bg-[#f4d7b8] px-6 text-sm font-semibold text-[#1a1110] shadow-lg shadow-[#f4d7b8]/15 transition hover:bg-[#ffe5c8] focus:outline-none focus:ring-4 focus:ring-[#f4d7b8]/25 disabled:pointer-events-none disabled:opacity-70",
        className,
      )}
      ref={ref}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = "Button";

export function WaitlistExperience(): ReactElement {
  const countryPickerRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<CountryCode>("US");
  const [countrySearch, setCountrySearch] = useState("");
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [message, setMessage] = useState("");

  const countries = useMemo(
    () =>
      getCountries()
        .map((code) => ({
          code,
          callingCode: getCountryCallingCode(code),
          name: countryNames.of(code) ?? code,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );

  const filteredCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();

    if (!query) return countries;

    return countries.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        item.callingCode.includes(query.replace(/^\+/, "")),
    );
  }, [countries, countrySearch]);

  const callingCode = getCountryCallingCode(country);

  useEffect(() => {
    if (!isCountryOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        countryPickerRef.current &&
        !countryPickerRef.current.contains(event.target as Node)
      ) {
        setIsCountryOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);

    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [isCountryOpen]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitState("submitting");
    setMessage("");

    const parsedPhone = parsePhoneNumberFromString(phone, country);

    if (!parsedPhone?.isValid()) {
      setSubmitState("error");
      setMessage("Please enter a valid business phone number.");
      return;
    }

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: parsedPhone.number,
          country,
          callingCode,
        }),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to submit the form.");
      }

      setSubmitState("success");
      setName("");
      setPhone("");
      setCountry("US");
    } catch (error) {
      setSubmitState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  const isSubmitting = submitState === "submitting";

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#030202] text-white">
      <div className="fixed inset-0 overflow-hidden">
        <GLSLHills
          cameraZ={175}
          className="absolute inset-0 h-full w-full -translate-x-[4vw] translate-y-[21vh] scale-x-[0.92] scale-y-[0.58] opacity-95"
          height="100%"
          planeSize={256}
          speed={0.48}
          width="100%"
        />
      </div>
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_56%,rgba(255,255,255,0.1),transparent_32%),linear-gradient(180deg,#030202_0%,rgba(3,2,2,0.06)_26%,rgba(3,2,2,0.22)_60%,rgba(3,2,2,0.62)_100%)]" />

      <section className="relative z-10 flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#f4d7b8]/80">
              Portive
            </p>
            <h1 className="text-3xl font-semibold leading-tight tracking-normal text-white sm:text-[2.15rem]">
              Book a Portive demo
            </h1>
            <p className="mx-auto mt-4 max-w-[31rem] text-sm leading-6 text-white/72">
              Leave your name and business phone number. A member of the Portive
              team will reach out to arrange a short live demo.
            </p>
          </div>

          <div className="relative mx-auto max-w-[420px] rounded-[1.75rem] border border-white/18 bg-[#171110]/50 p-5 shadow-[0_28px_90px_rgba(0,0,0,0.58),0_0_55px_rgba(244,215,184,0.08)] backdrop-blur-2xl sm:p-6">
            <div className="pointer-events-none absolute inset-0 rounded-[2rem] bg-[linear-gradient(135deg,rgba(255,255,255,0.11),rgba(255,255,255,0.035)_42%,rgba(255,255,255,0.015)_100%)]" />
            <div className="pointer-events-none absolute inset-px rounded-[calc(2rem-1px)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-1px_0_rgba(255,255,255,0.05)]" />

            {submitState === "success" ? (
              <div className="relative z-10 flex min-h-[260px] flex-col items-center justify-center text-center">
                <CheckCircle2 className="mb-5 h-14 w-14 text-[#f4d7b8]" />
                <h2 className="text-2xl font-semibold text-white">
                  Thank you. We received your details.
                </h2>
                <p className="mt-3 max-w-sm text-base leading-7 text-white/70">
                  A member of the Portive team will reach out to arrange your
                  short live demo.
                </p>
              </div>
            ) : (
              <form className="relative z-10 space-y-4" onSubmit={handleSubmit}>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/86">
                    <User className="h-4 w-4 text-[#f4d7b8]" />
                    Name
                  </span>
                  <Input
                    autoComplete="name"
                    className="pl-5"
                    name="name"
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your Full Name"
                    required
                    type="text"
                    value={name}
                  />
                </label>

                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/86">
                    <Phone className="h-4 w-4 text-[#f4d7b8]" />
                      Phone Number
                  </span>
                  <div className="grid h-12 grid-cols-[8.75rem_1fr] overflow-visible rounded-[1.5rem] border border-white/12 bg-white/[0.07] shadow-inner shadow-black/20 transition focus-within:border-[#f4d7b8]/70 focus-within:ring-4 focus-within:ring-[#f4d7b8]/10 max-[420px]:grid-cols-[8.25rem_1fr]">
                    <div
                      className="relative flex items-center border-r border-white/12"
                      ref={countryPickerRef}
                    >
                      <button
                        aria-expanded={isCountryOpen}
                        aria-haspopup="listbox"
                        className="flex h-full w-full items-center gap-3 pl-5 pr-9 text-sm font-semibold text-white outline-none max-[420px]:gap-2 max-[420px]:pl-4"
                        onClick={() => setIsCountryOpen((open) => !open)}
                        type="button"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-black/10">
                          <CountryFlag
                            className="h-full w-full object-cover"
                            country={country}
                          />
                        </span>
                        <span>+{callingCode}</span>
                      </button>
                      <ChevronDown
                        className={cn(
                          "pointer-events-none absolute right-4 h-4 w-4 text-white/62 transition",
                          isCountryOpen && "rotate-180",
                        )}
                      />

                      {isCountryOpen && (
                        <div className="absolute bottom-[calc(100%+0.5rem)] left-0 z-30 w-[25.5rem] max-w-[calc(100vw-3rem)] rounded-lg border border-[#e8ddcf] bg-white p-3 text-[#171717] shadow-2xl shadow-black/35">
                          <div className="flex h-12 items-center gap-3 rounded-md border border-[#8b5cf6] bg-white px-3">
                            <Search className="h-5 w-5 text-[#9aa1af]" />
                            <input
                              autoComplete="off"
                              className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#737b8c]"
                              onChange={(event) =>
                                setCountrySearch(event.target.value)
                              }
                              placeholder="Search countries..."
                              type="search"
                              value={countrySearch}
                            />
                          </div>

                          <div
                            className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1"
                            role="listbox"
                          >
                            {filteredCountries.map((item) => {
                              const isSelected = item.code === country;

                              return (
                                <button
                                  aria-selected={isSelected}
                                  className={cn(
                                    "flex w-full items-center gap-4 rounded-md px-3 py-3 text-left transition hover:bg-[#f0f2f5]",
                                    isSelected && "bg-[#e9edf2]",
                                  )}
                                  key={item.code}
                                  onClick={() => {
                                    setCountry(item.code);
                                    setCountrySearch("");
                                    setIsCountryOpen(false);
                                  }}
                                  role="option"
                                  type="button"
                                >
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f5f1eb] shadow-sm ring-1 ring-black/5">
                                    <CountryFlag
                                      className="h-full w-full object-cover"
                                      country={item.code}
                                      title={item.name}
                                    />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block truncate text-sm font-bold text-[#111827]">
                                      {item.name}
                                    </span>
                                    <span className="mt-0.5 block text-sm text-[#64748b]">
                                      +{item.callingCode}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                    <input
                      autoComplete="tel-national"
                      className="h-full min-w-0 bg-transparent px-5 text-sm text-white outline-none placeholder:text-white/38 max-[420px]:px-4"
                      inputMode="tel"
                      name="phone"
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="(555) 123-4567"
                      required
                      type="tel"
                      value={phone}
                    />
                  </div>
                </label>

                {submitState === "error" && (
                  <p className="rounded-2xl border border-red-300/20 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-100">
                    {message}
                  </p>
                )}

                <Button className="w-full" disabled={isSubmitting} type="submit">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Sending
                    </>
                  ) : (
                    "Request live demo"
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
