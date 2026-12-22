"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  ROLE_META,
  type DailyPace,
  type LearnerRole,
  type ResourceType,
  type UserProfile,
} from "@/lib/types";
import { paint } from "@/lib/gallery/paint";
import { PACE_SHORT } from "@/lib/labels";
import { Modal, ModalArt } from "./Modal";

interface GoalOnboardingModalProps {
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
}

const ROLES: LearnerRole[] = ["builder", "product", "switcher", "founder"];
const PACES: DailyPace[] = ["2m", "5m", "10m"];
const ROLE_ART: Record<LearnerRole, ResourceType> = {
  builder: "short",
  product: "article",
  switcher: "reel",
  founder: "youtube",
};

export function GoalOnboardingModal({ profile, onSave, onClose }: GoalOnboardingModalProps) {
  const [role, setRole] = useState(profile.role);
  const [pace, setPace] = useState(profile.pace);

  return (
    <Modal
      label="How do you want to learn?"
      onClose={onClose}
      art={<ModalArt src={paint(ROLE_ART[role], `${role} ${pace}`).src} />}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1 text-[32px] leading-[1.05] font-semibold tracking-[-0.042em] text-balance">
          How do you want to learn?
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="round tone-quiet -mr-2.5"
        >
          <X size={21} strokeWidth={1.7} />
        </button>
      </div>
      <p className="mt-2 text-[16px] leading-[1.45] text-pretty text-[var(--mute)]">
        Every article and video will be broken down to fit you.
      </p>

      <h3 id="lens-role" className="mt-8 mb-3 text-[16px] font-semibold">
        Who are you?
      </h3>
      <div
        role="group"
        aria-labelledby="lens-role"
        className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2"
      >
        {ROLES.map((r) => (
          <Choice key={r} on={role === r} onPick={() => setRole(r)}>
            {ROLE_META[r].label}
          </Choice>
        ))}
      </div>

      <h3 id="lens-pace" className="mt-[30px] mb-3 text-[16px] font-semibold">
        Your daily budget
      </h3>
      <div role="group" aria-labelledby="lens-pace" className="grid grid-cols-3 gap-2">
        {PACES.map((p) => (
          <Choice key={p} on={pace === p} onPick={() => setPace(p)}>
            {PACE_SHORT[p]}
          </Choice>
        ))}
      </div>

      <div className="mt-9 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSave({ ...profile, onboarded: true })}
          className="pill pill-lg tone-quiet -ml-[18px] px-[18px]!"
        >
          {profile.onboarded ? "Cancel" : "Skip for now"}
        </button>
        <button
          type="button"
          onClick={() => onSave({ role, pace, onboarded: true })}
          className="pill pill-lg tone-main px-[30px]!"
        >
          Save my lens
        </button>
      </div>
    </Modal>
  );
}

function Choice({
  on,
  onPick,
  children,
}: {
  on: boolean;
  onPick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={`min-h-16 rounded-[20px] px-5 text-left text-[17px] font-semibold tracking-[-0.015em] transition-colors max-[900px]:px-4 ${
        on ? "tone-main" : "tone-fill"
      }`}
    >
      {children}
    </button>
  );
}
