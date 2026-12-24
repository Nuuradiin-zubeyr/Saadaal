import Image from "next/image";

export function BrandLogo({ size = 40 }: { size?: number }) {
  return (
    <Image
      src="/saadaal-logo.png"
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full object-contain"
      unoptimized
      loading="eager"
    />
  );
}
