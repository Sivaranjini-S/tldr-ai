/** The words outside the museum, before you walk in. */
export function Foyer({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="late pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-[clamp(40px,8vh,84px)] text-center">
      <h1 className="max-w-[720px] text-[44px] leading-[1.06] font-semibold tracking-[-0.04em] text-balance max-[900px]:text-[32px]">
        Every link you save becomes a painting
      </h1>
      <button
        type="button"
        onClick={onEnter}
        className="pill pill-lg tone-main pointer-events-auto mt-6"
      >
        Step inside
      </button>
    </div>
  );
}
