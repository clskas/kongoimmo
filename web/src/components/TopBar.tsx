import { Logo } from "./Logo";

type Props = {
  subtitle?: string;
  title?: string;
};

export function TopBar({ subtitle, title }: Props) {
  return (
    <div className="shrink-0 bg-earth px-3.5 pb-3 pt-2.5 text-white">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-white/15">
          <Logo size={24} />
        </div>
        <div>
          <div className="text-[13px] font-semibold">KongoImmo</div>
          {subtitle && <div className="text-[9px] opacity-65">{subtitle}</div>}
        </div>
        <div className="ml-auto opacity-80">☰</div>
      </div>
      {title && <div className="mt-1 text-xs font-medium opacity-85">{title}</div>}
    </div>
  );
}
