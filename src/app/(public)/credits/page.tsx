import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PHOTO_CREDITS } from "@/lib/demo/photo-credits";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = {
  title: "Photo credits",
  robots: { index: false },
};

/** Attribution for the sample photos. Only exists in preview mode. */
export default function CreditsPage() {
  if (!isDemoMode()) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold sm:text-4xl">Photo credits</h1>
      <p className="text-ink-muted mt-3 text-lg">
        The sample product photos in this preview are from Wikimedia Commons, used under the
        licences below. They were resized only.
      </p>

      <ul className="mt-8 divide-y rounded-xl border bg-white">
        {PHOTO_CREDITS.map((c) => (
          <li key={c.file} className="flex items-center gap-4 p-4">
            <div className="bg-subtle relative size-16 shrink-0 overflow-hidden rounded-lg">
              <Image src={c.file} alt={c.product} fill sizes="64px" className="object-cover" />
            </div>
            <div className="min-w-0 text-sm">
              <p className="text-ink font-semibold">{c.product}</p>
              <p className="text-ink-muted mt-0.5 break-words">
                <a
                  href={c.source}
                  className="text-teal-dark underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  “{c.title}”
                </a>{" "}
                by {c.author},{" "}
                {c.licenseUrl ? (
                  <a
                    href={c.licenseUrl}
                    className="text-teal-dark underline"
                    target="_blank"
                    rel="noopener noreferrer license"
                  >
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
