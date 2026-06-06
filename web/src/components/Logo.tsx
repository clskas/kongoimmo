import Image from "next/image";

type Props = {
  size?: number;
  className?: string;
  alt?: string;
};

export function Logo({ size = 28, className = "", alt = "KongoImmo" }: Props) {
  return (
    <Image
      src="/kongoimmologo.png"
      alt={alt}
      width={size}
      height={size}
      className={`object-contain ${className}`}
      priority
    />
  );
}
