import type { ReactNode } from "react";
import { cn } from "./ui/utils";

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  imageUrl: string;
  /** Extra content above the title (e.g. back link) */
  eyebrow?: ReactNode;
  className?: string;
  overlayClassName?: string;
};

export default function PageHeader({
  title,
  subtitle,
  imageUrl,
  eyebrow,
  className,
  overlayClassName,
}: PageHeaderProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden text-white min-h-[min(42vh,22rem)] flex items-center",
        className,
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-105 object-cover object-center"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      ) : null}
      <div
        className={cn(
          "absolute inset-0",
          overlayClassName || (imageUrl
            ? "bg-gradient-to-r from-slate-950/90 via-slate-900/78 to-amber-950/60"
            : "bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800"),
        )}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        {eyebrow ? <div className="mb-4">{eyebrow}</div> : null}
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight drop-shadow-sm max-w-4xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-4 text-lg md:text-xl text-amber-100/95 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        ) : null}
      </div>
    </section>
  );
}
