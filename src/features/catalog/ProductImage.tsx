import Image from "next/image";
import { SprayCan } from "lucide-react";

export function ProductImage({ src, alt, priority = false }: { src: string | null; alt: string; priority?: boolean }) {
  if (!src) {
    return <div className="flex aspect-square items-center justify-center bg-muted text-muted-foreground" aria-label={`${alt} ပုံမရှိသေးပါ`}><SprayCan className="size-10" strokeWidth={1.25} aria-hidden="true" /></div>;
  }
  return <div className="relative aspect-square overflow-hidden bg-white"><Image src={src} alt={alt} fill sizes="(max-width: 640px) 50vw, 240px" priority={priority} className="object-contain p-1" /></div>;
}
