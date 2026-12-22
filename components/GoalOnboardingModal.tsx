"use client";

import { useState } from "react";
import { X, Compass, Clock, Check } from "lucide-react";
import {
  PACE_META,
  ROLE_META,
  type DailyPace,
  type LearnerRole,
  type UserProfile,
} from "@/lib/types";

interface GoalOnboardingModalProps {
  open: boolean;
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
}

const ROLES: LearnerRole[] = ["builder", "product", "switcher", "founder"];
const PACES: DailyPace[] = ["2m", "5m", "10m"];

export function GoalOnboardingModal({
  open,
  profile,
  onSave,
  onClose,
}: GoalOnboardingModalProps) {
  const [role, setRole] = useState<LearnerRole>(profile.role);
  const [pace, setPace] = useState<DailyPace>(profile.pace);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="apple-card animate-fade-up relative z-10 w-full max-w-lg rounded-3xl p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5" />
              Personalize in 20 seconds
            </div>
            <h2 className="text-[22px] font-semibold tracking-tight text-[var(--text)]">
              How do you want to learn?
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Every article and video will be broken down through your lens and reading pace.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Role */}
        <div className="mb-5">
          <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Who are you?
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ROLES.map((r) => {
              const active = role === r;
              const meta = ROLE_META[r];
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`relative flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--text)]">
                      {meta.label}
                    </span>
                    {active && (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <span className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                    {meta.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pace */}
        <div className="mb-6">
          <p className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5" />
            Your daily budget
          </p>
          <div className="grid grid-cols-3 gap-2">
            {PACES.map((p) => {
              const active = pace === p;
              const meta = PACE_META[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPace(p)}
                  className={`flex flex-col items-center rounded-2xl border px-3 py-3 text-center transition-all cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span className="text-[13px] font-semibold text-[var(--text)]">
                    {meta.label}
                  </span>
                  <span className="mt-0.5 text-[10.5px] leading-tight text-[var(--text-secondary)]">
                    {p === "2m" ? "3 bullets" : p === "5m" ? "4–5 bullets" : "6 bullets"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSave({ ...profile, onboarded: true });
              onClose();
            }}
            className="text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({ role, pace, onboarded: true });
              onClose();
            }}
            className="flex h-10 items-center gap-2 rounded-full bg-[var(--text)] px-6 text-[13px] font-medium text-[var(--bg)] transition-transform active:scale-[0.98] hover:opacity-90 cursor-pointer"
          >
            Save my lens
          </button>
        </div>
      </div>
    </div>
  );
}
