import { SectionHeading } from "@/components/ui/section-heading";
import { sectionMeta } from "@/config/site";
import type { SectionCopy, SignalContent } from "@/content/types";

interface SignalProps {
  signal: SignalContent;
  copy: SectionCopy;
}

/**
 * What I do, said plainly: one line, then four things I do for a company,
 * each with a sentence and a link to where it happened.
 */
export function Signal({ signal, copy }: SignalProps) {
  const meta = sectionMeta("signal");
  return (
    <section
      id={meta.id}
      aria-labelledby={`${meta.id}-title`}
      className="px-5 py-12 md:px-10 md:py-32"
    >
      <div className="mx-auto grid max-w-[90rem] md:grid-cols-12">
        <div className="md:col-span-10 md:col-start-2 lg:col-span-8 lg:col-start-3">
          <SectionHeading id={meta.id} colorVar={meta.colorVar}>
            {copy.label}
          </SectionHeading>
          <p className="phrase-wrap max-w-[24em] text-[1.375rem] leading-[1.45] font-semibold tracking-tight text-balance md:text-[2.15rem] [:lang(zh)_&]:leading-[1.5]">
            {signal.claim}
          </p>

          <ul className="mt-8 grid border-t border-graticule md:mt-12 md:grid-cols-2 md:gap-x-10">
            {signal.items.map((item) => (
              <li key={item.href} className="border-b border-graticule">
                <a href={item.href} className="vs-row group block h-full py-5">
                  <span className="text-lg font-semibold underline decoration-control decoration-1 underline-offset-[0.3em] transition-colors group-hover:decoration-ink">
                    {item.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="ml-1.5 inline-block text-ink-soft transition-transform group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                  <span className="mt-2 block">{item.body}</span>
                </a>
              </li>
            ))}
          </ul>

          <p className="mt-10 max-w-[40rem] md:text-lg">{signal.trace}</p>
          <p className="mt-4 max-w-[40rem]">{signal.context}</p>
        </div>
      </div>
    </section>
  );
}
