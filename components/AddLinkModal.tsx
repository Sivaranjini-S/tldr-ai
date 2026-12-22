"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { PACE_META, type LearningItem, type UserProfile } from "@/lib/types";
import { paint } from "@/lib/gallery/paint";
import { ROLE_AUDIENCE, TYPE_LABEL } from "@/lib/labels";
import { summarize } from "@/lib/summarize";
import { detectResourceType } from "@/lib/url";
import { Modal, ModalArt } from "./Modal";

export interface LinkDraft {
  url?: string;
  topic?: string;
  title?: string;
  /** Why the page couldn't be read. Asks for its text straight away. */
  pasteReason?: string;
  placeholder?: string;
}

interface AddLinkModalProps {
  draft: LinkDraft;
  topics: string[];
  profile: UserProfile;
  onClose: () => void;
  onSaveItem: (item: LearningItem) => void;
}

export function AddLinkModal({
  draft,
  topics,
  profile,
  onClose,
  onSaveItem,
}: AddLinkModalProps) {
  const [url, setUrl] = useState(draft.url ?? "");
  const [topic, setTopic] = useState(draft.topic ?? "");
  const [title, setTitle] = useState(draft.title ?? "");
  const [text, setText] = useState("");
  const [pasteReason, setPasteReason] = useState(draft.pasteReason ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const link = url.trim();
  const isLink = /^https?:\/\/[^\s.]+\.\S+/.test(link);
  const type = isLink ? detectResourceType(link) : null;

  function close() {
    if (!loading) onClose();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!link) return setError("Paste a link to get started.");
    if (!isLink) return setError("Paste a full link, starting with https://");
    if (pasteReason && !text.trim()) {
      return setError("Paste the text or caption so tldr.ai can break it down.");
    }

    setError("");
    setLoading(true);
    const result = await summarize(
      {
        url: link,
        rawText: text.trim() || undefined,
        topic: topic.trim() || undefined,
        customTitle: title.trim() || undefined,
      },
      profile
    );
    if (result.kind === "item") return onSaveItem(result.item);

    setLoading(false);
    if (result.kind === "paste") {
      setPasteReason(result.reason);
      if (result.suggestedTitle && !title) setTitle(result.suggestedTitle);
    } else {
      setError(result.message);
    }
  }

  return (
    <Modal
      label="Add a link"
      onClose={close}
      art={
        type ? (
          <ModalArt src={paint(type, link).src} />
        ) : (
          <p className="px-8 py-9 text-[27px] leading-[1.08] font-semibold tracking-[-0.035em]">
            Every link becomes a painting on your wall.
          </p>
        )
      }
    >
      <form onSubmit={submit} noValidate>
        <div className="flex items-center justify-between">
          <h2 className="text-[30px] font-semibold tracking-[-0.04em]">Add a link</h2>
          <button
            type="button"
            onClick={close}
            disabled={loading}
            aria-label="Close"
            className="round tone-quiet -mr-2.5"
          >
            <X size={21} strokeWidth={1.7} />
          </button>
        </div>
        <p className="mt-1.5 text-[16px] leading-[1.45] text-[var(--mute)]">
          YouTube videos, Shorts, articles, Reels and X posts, tailored for{" "}
          {ROLE_AUDIENCE[profile.role]} as a {PACE_META[profile.pace].label}.
        </p>

        <div className="mt-6 mb-2 flex justify-between text-[15px] font-medium">
          <label htmlFor="link-url">Link</label>
          <span role="status" className="text-[var(--gold)]">
            {type && TYPE_LABEL[type]}
          </span>
        </div>
        <input
          id="link-url"
          type="url"
          data-autofocus={draft.pasteReason ? undefined : true}
          value={url}
          readOnly={loading}
          onChange={(e) => {
            setUrl(e.target.value);
            setPasteReason("");
            setError("");
          }}
          placeholder={draft.placeholder ?? "https://"}
          autoComplete="off"
          className="field h-[54px] text-[17px]!"
        />

        {pasteReason && (
          <div className="rise mt-4">
            <label htmlFor="link-text" className="mb-2 block text-[15px] leading-[1.45]">
              {pasteReason}
            </label>
            <textarea
              id="link-text"
              data-autofocus
              value={text}
              readOnly={loading}
              onChange={(e) => {
                setText(e.target.value);
                setError("");
              }}
              rows={4}
              placeholder="Paste the caption, thread or article text here"
              className="field resize-none py-3.5! leading-[1.45]"
            />
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3 text-[15px] font-medium">
          <label>
            Topic, optional
            <input
              list="topics"
              value={topic}
              readOnly={loading}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Auto-detect"
              className="field mt-2 h-12 font-normal"
            />
          </label>
          <datalist id="topics">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <label>
            Title, optional
            <input
              value={title}
              readOnly={loading}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Auto-detect"
              className="field mt-2 h-12 font-normal"
            />
          </label>
        </div>

        <p
          role="alert"
          className="mt-3.5 min-h-[22px] text-[15px] leading-[1.45] text-[var(--gold)] [overflow-wrap:anywhere]"
        >
          {error}
        </p>
        <button
          type="submit"
          disabled={loading}
          className="pill tone-main mt-2 h-[54px]! w-full text-[17px]!"
        >
          {loading ? "Breaking it down…" : "Break it down"}
        </button>
      </form>
    </Modal>
  );
}
