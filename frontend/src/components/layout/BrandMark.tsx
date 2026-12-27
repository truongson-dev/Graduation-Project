type BrandMarkProps = { className?: string };

/** Shared SoftSkill AI shield emblem. */
export function BrandMark({ className = 'h-10 w-10' }: BrandMarkProps) {
  return (
    <img
      src="/softskill-emblem.png"
      alt=""
      aria-hidden="true"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}
