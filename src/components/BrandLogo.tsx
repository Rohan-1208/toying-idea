import { Link } from "react-router-dom";

const SIZES = {
  sm: { img: 30, text: "text-lg" },
  md: { img: 40, text: "text-xl" },
  lg: { img: 52, text: "text-2xl" },
};

export function BrandLogo({
  size = "md",
  showWordmark = true,
  to = "/",
  className = "",
  wordmarkClassName = "",
}: {
  size?: keyof typeof SIZES;
  showWordmark?: boolean;
  to?: string | false;
  className?: string;
  wordmarkClassName?: string;
}) {
  const { img, text } = SIZES[size];
  const inner = (
    <>
      <img
        src="/logo.png"
        alt="Toying Idea"
        width={img}
        height={img}
        className="object-contain"
        style={{ height: img, width: "auto" }}
      />
      {showWordmark && (
        <span
          className={`whitespace-nowrap font-display font-bold leading-none tracking-[-0.01em] ${text} ${wordmarkClassName || "text-ink"}`}
        >
          Toying Idea
        </span>
      )}
    </>
  );

  if (to !== false) {
    return (
      <Link to={to || "/"} className={`flex min-w-0 items-center gap-2 sm:gap-2.5 ${className}`}>
        {inner}
      </Link>
    );
  }

  return <div className={`flex min-w-0 items-center gap-2 sm:gap-2.5 ${className}`}>{inner}</div>;
}
