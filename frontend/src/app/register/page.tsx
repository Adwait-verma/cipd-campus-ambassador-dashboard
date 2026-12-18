"use client";

import Link from "next/link";
import { useState } from "react";
import BrandLogo from "@/components/BrandLogo";
import { withBasePath } from "@/lib/api";
import PasswordInput from "@/components/PasswordInput";

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    instagramHandle: "",
    college: "",
    graduationYear: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function updateField(field: keyof typeof form, value: string) {
    setSuccess(false);
    setMessage("");

    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setMessage("");
    setSuccess(false);

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phoneNumber.trim() ||
      !form.instagramHandle.trim() ||
      !form.college.trim() ||
      !form.graduationYear.trim() ||
      !form.password ||
      !form.confirmPassword
    ) {
      setMessage("Please fill in all required fields.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (form.password.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }

    try {
      const response = await fetch(withBasePath("/api/register"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: form.fullName,
          email: form.email,
          phone_number: form.phoneNumber.trim(),
          instagram_handle: form.instagramHandle.trim(),
          college_name: form.college,
          graduation_year: Number(form.graduationYear),
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Registration failed.");
        return;
      }

      setSuccess(true);

      setForm({
        fullName: "",
        email: "",
        phoneNumber: "",
        instagramHandle: "",
        college: "",
        graduationYear: "",
        password: "",
        confirmPassword: "",
      });
    } catch {
      setMessage(
        "Could not connect to the backend. Make sure FastAPI is running."
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7F7]">
      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">

        {/* Left side */}
        <section className="hidden bg-[#202629] p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <BrandLogo className="w-44" />

          </div>

          <div className="max-w-lg">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#9383D8]">
              Become an Ambassador
            </p>

            <h1 className="mt-5 text-5xl font-bold leading-tight">
              Be part of your campus community.
            </h1>

            <p className="mt-6 text-base leading-7 text-gray-300">
              Join the Campus Ambassador programme, promote official campaigns,
              connect your Instagram account and build a measurable record of
              your impact.
            </p>

            <div className="mt-10 space-y-4">
              {[
                "Participate in official programme campaigns",
                "Track verified reach and engagement",
                "Compete on a normalized leaderboard",
                "See your campaign rankings",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#54B9B4]/20 text-sm font-bold text-[#54B9B4]">
                    ✓
                  </div>

                  <p className="text-sm text-gray-300">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-gray-500">
            IIIT-Delhi · Campus Ambassador Programme
            <a href="https://cipd.iiitd.ac.in/" target="_blank" rel="noreferrer" className="mt-2 block text-[#54B9B4] underline">
              Visit the official programme website ↗
            </a>
          </p>
        </section>

        {/* Registration form */}
        <section className="flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-2xl">

            <div className="mb-8 lg:hidden">
              <BrandLogo className="w-36" />
            </div>

            <p className="text-sm font-semibold uppercase tracking-wider text-[#238C89]">
              Ambassador Registration
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#202629]">
              Create your account
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500">
              Register your profile first. You will become eligible for
              campaign scoring after connecting and verifying a supported
              social account.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-8 rounded-2xl border border-gray-200 bg-white p-7 shadow-sm"
            >
              <p className="mb-5 text-sm text-gray-600">All registration fields are required.</p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                <div className="md:col-span-2">
                  <label htmlFor="full-name" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Full name
                  </label>

                  <input
                    id="full-name"
                    name="full_name"
                    required
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) =>
                      updateField("fullName", e.target.value)
                    }
                    placeholder="Enter your full name"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Email
                  </label>

                  <input
                    id="email"
                    name="email"
                    required
                    autoComplete="email"
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      updateField("email", e.target.value)
                    }
                    placeholder="you@example.com"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                </div>

                <div>
                  <label htmlFor="phone-number" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Mobile number (WhatsApp)
                  </label>
                  <input
                    id="phone-number"
                    name="phone_number"
                    required
                    type="tel"
                    autoComplete="tel"
                    value={form.phoneNumber}
                    onChange={(e) => updateField("phoneNumber", e.target.value)}
                    placeholder="+91 9876543210"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                  <p className="mt-1 text-xs text-gray-600">Used by programme administrators to contact you about campaigns.</p>
                </div>

                <div>
                  <label htmlFor="instagram-handle" className="text-xs font-semibold uppercase tracking-wider text-gray-600">Instagram username</label>
                  <input id="instagram-handle" name="instagram_handle" value={form.instagramHandle} onChange={(e) => updateField("instagramHandle", e.target.value)} placeholder="@your_username" maxLength={31} required autoCapitalize="none" spellCheck={false} className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]" />
                  <p className="mt-1 text-xs text-gray-600">Your administrator can use this to identify your account. You will still need to connect Instagram to verify ownership.</p>
                </div>

                <div>
                  <label htmlFor="college-name" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    College / University
                  </label>

                  <input
                    id="college-name"
                    name="college_name"
                    required
                    autoComplete="organization"
                    value={form.college}
                    onChange={(e) =>
                      updateField("college", e.target.value)
                    }
                    placeholder="e.g. IIIT Delhi"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                </div>

                <div>
                  <label htmlFor="graduation-year" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Graduation year
                  </label>

                  <input
                    id="graduation-year"
                    name="graduation_year"
                    required
                    type="number"
                    min="2026"
                    max="2035"
                    value={form.graduationYear}
                    onChange={(e) =>
                      updateField("graduationYear", e.target.value)
                    }
                    placeholder="2028"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Programme status
                  </label>

                  <div className="mt-2 flex h-[46px] items-center rounded-xl border border-[#E5DFF6] bg-[#F6F3FC] px-4">
                    <span className="text-sm font-semibold text-[#735FC7]">
                      Pending Instagram connection
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="new-password" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Password
                  </label>

                  <PasswordInput
                    id="new-password"
                    name="password"
                    required
                    autoComplete="new-password"
                    type="password"
                    value={form.password}
                    onChange={(e) =>
                      updateField("password", e.target.value)
                    }
                    placeholder="Create a password"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                </div>

                <div>
                  <label htmlFor="confirm-password" className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Confirm password
                  </label>

                  <PasswordInput
                    id="confirm-password"
                    name="confirm_password"
                    required
                    autoComplete="new-password"
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) =>
                      updateField("confirmPassword", e.target.value)
                    }
                    placeholder="Repeat your password"
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#54B9B4]"
                  />
                </div>
              </div>

              {message && (
                <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700">
                  {message}
                </div>
              )}

              {success && (
                <div role="status" className="mt-5 rounded-xl border border-[#BDE3E0] bg-[#EDF8F7] p-5">
                  <p className="font-semibold text-[#238C89]">
                    Registration successful.
                  </p>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Your profile is pending Instagram verification.{" "}
                    <Link href="/login" className="font-semibold text-[#238C89] underline">Sign in</Link>
                    {" "}and open <strong>How It Works</strong> for the setup steps and WhatsApp invite.
                  </p>
                </div>
              )}

              <p className="mt-6 text-xs leading-5 text-gray-500">
                By creating an account you agree to the{" "}
                <Link href="/terms" className="font-semibold text-[#238C89] underline">Terms of Service</Link>{" "}
                and confirm you have read the{" "}
                <Link href="/privacy" className="font-semibold text-[#238C89] underline">Privacy Policy</Link>.
              </p>

              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-[#202629] py-3.5 text-sm font-semibold text-white transition hover:bg-[#343B3E]"
              >
                Create Ambassador Account
              </button>

              <p className="mt-4 break-words text-sm leading-6 text-gray-600">
                Your welcome email comes from <strong>cipd.ambassadors@gmail.com</strong>.
                If it doesn&apos;t appear in your inbox, check Spam and select <strong>Not spam</strong>.
              </p>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#238C89]"
                >
                  Sign in
                </Link>
              </p>
            </div>

            <section className="mt-6 rounded-2xl border border-[#E5DFF6] bg-[#F6F3FC] p-5">
              <p className="font-semibold text-[#202629]">
                How ambassador eligibility works
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Registration creates your account and Campus Ambassador
                profile. However, only users with a connected and
                verified Instagram account will be treated as
                active ambassadors for campaign metrics, normalization,
                leaderboard ranking.
              </p>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}
