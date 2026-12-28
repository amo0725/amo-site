import { PhoneFold } from "@/components/ui/phone-fold";
import { SectionHeading } from "@/components/ui/section-heading";
import { sectionMeta } from "@/config/site";
import type {
  ExperienceTrack,
  Locale,
  SectionCopy,
  UiStrings,
} from "@/content/types";
import { AreaList } from "@/features/experience/area-list";
import { TrackFlowView } from "@/features/experience/track-flow";
import { fill } from "@/lib/i18n";

interface ExperienceProps {
  tracks: readonly ExperienceTrack[];
  copy: SectionCopy;
  ui: UiStrings["experience"];
  locale: Locale;
}

export const TRACK_COLORS = ["--band-2", "--band-6"];

/** A body of work's own page, with the full write-up. */
export const trackHref = (locale: Locale, id: string) =>
  `/${locale}/experience/${id}`;

/**
 * Headline figures under a track's title: the figure, then what it counts,
 * each on a hairline.
 */
export function TrackStats({ track }: { track: ExperienceTrack }) {
  if (!track.stats?.length) return null;
  return (
    <dl className="mt-7 grid max-w-[30rem] grid-cols-3 gap-4">
      {track.stats.map((s) => (
        <div
          key={s.label}
          className="grid content-start border-t border-graticule pt-3"
        >
          <dt className="order-2 mt-1.5 text-sm leading-snug text-balance text-ink-soft">
            {s.label}
          </dt>
          <dd className="order-1 text-xl leading-none font-extrabold tabular font-expanded">
            {s.figure}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A track's kicker: a short rule in its pen colour. */
export function TrackKicker({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="grow-x mb-5 block h-0.5 w-16 origin-left"
      style={{ background: color }}
    />
  );
}

/**
 * Bodies of work, one after the other. Described by domain and scope,
 * not by employer or dates: what the reader needs is what was owned.
 */
export function Experience({ tracks, copy, ui, locale }: ExperienceProps) {
  const meta = sectionMeta("experience");
  const main = tracks.filter((t) => !t.earlier);
  const earlier = tracks.filter((t) => t.earlier);
  return (
    <section
      id={meta.id}
      aria-labelledby={`${meta.id}-title`}
      className="border-t border-graticule px-5 py-12 md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-[90rem]">
        <SectionHeading id={meta.id} colorVar={meta.colorVar} lead={copy.lead}>
          {copy.label}
        </SectionHeading>

        <div className="space-y-14 md:space-y-28">
          {main.map((track, t) => {
            const color = `var(${TRACK_COLORS[t % TRACK_COLORS.length]})`;
            return (
              <article
                key={track.id}
                aria-labelledby={`xp-${track.id}`}
                className="grid gap-6 md:gap-10 lg:grid-cols-12"
              >
                <header className="lg:col-span-5 lg:self-start xl:col-span-4 lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
                  <TrackKicker color={color} />
                  <h3
                    id={`xp-${track.id}`}
                    className="text-xl leading-tight font-extrabold font-expanded [overflow-wrap:anywhere] md:text-2xl"
                  >
                    {track.short}
                  </h3>
                  <p className="mt-4 text-ink-soft">
                    {track.tagline ?? track.role}
                  </p>
                  <TrackStats track={track} />
                  {/* Phones: what the work was, in words; from md the
                      drawing beside it says it. */}
                  {track.flow ? (
                    <p className="mt-6 md:hidden">{track.summary}</p>
                  ) : null}
                  <a href={trackHref(locale, track.id)} className="go mt-6">
                    {ui.full}
                    <span className="sr-only">: {track.short}</span>
                  </a>
                </header>

                <div className="min-w-0 lg:col-span-7 xl:col-span-8">
                  {track.flow ? (
                    <PhoneFold
                      summaryClassName="flex items-center justify-between border-t border-graticule py-3 text-sm font-semibold md:border-0 md:py-0 md:text-ink-soft"
                      summary={track.flow.label}
                    >
                      <div className="pb-6 md:pb-0">
                        <TrackFlowView
                          track={track}
                          flow={track.flow}
                          ui={ui}
                          titled
                        />
                      </div>
                    </PhoneFold>
                  ) : (
                    <p className="max-w-[40rem] leading-relaxed md:text-lg">
                      {track.summary}
                    </p>
                  )}

                  {/* Phones: the areas wait behind one line. From md up
                      they are shown. */}
                  <PhoneFold
                    className="md:mt-10"
                    summaryClassName="flex items-center justify-between border-y border-graticule py-3 text-sm font-semibold md:mb-3 md:border-0 md:py-0 md:text-sm md:text-ink-soft"
                    summary={fill(ui.areas, { count: track.areas.length })}
                  >
                    <AreaList track={track} ui={ui} />
                  </PhoneFold>

                  <PhoneFold
                    className="md:mt-6"
                    summaryClassName="flex items-center justify-between border-b border-graticule py-3 text-sm font-semibold md:border-0 md:py-0 md:text-sm md:text-ink-soft"
                    summary={
                      <span>
                        {ui.stack}
                        <span className="sr-only">: {track.short}</span>
                      </span>
                    }
                  >
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-3 pb-2 text-sm md:pt-2">
                      {track.stack.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </PhoneFold>
                </div>
              </article>
            );
          })}
        </div>

        {earlier.length > 0 ? (
          <div className="mt-14 border-t border-graticule pt-8 md:mt-28 md:pt-10">
            <h3 className="coord">
              {ui.earlier}
            </h3>
            <div className="mt-6 grid gap-10 md:grid-cols-2">
              {earlier.map((track) => (
                <article key={track.id} aria-labelledby={`xp-${track.id}`}>
                  <h4
                    id={`xp-${track.id}`}
                    className="text-xl font-extrabold font-expanded"
                  >
                    {track.short}
                  </h4>
                  <p className="mt-2">{track.domain}</p>
                  <p className="mt-1 text-sm font-semibold">{track.role}</p>
                  {/* Phones: the summary and highlights wait behind one
                      line; from md up they are shown. */}
                  <PhoneFold
                    className="mt-4"
                    summaryClassName="flex items-center justify-between border-y border-graticule py-3 text-sm font-semibold md:sr-only"
                    summary={
                      <span>
                        {fill(ui.highlights, { count: track.areas.length })}
                        <span className="sr-only">: {track.short}</span>
                      </span>
                    }
                  >
                    <p className="mt-3 max-w-[36rem] md:mt-0">
                      {track.summary}
                    </p>
                    {track.areas.length > 0 ? (
                      <ul className="bullets mt-4 space-y-2">
                        {track.areas.map((area) => (
                          <li key={area.title}>
                            <span className="font-semibold">{area.title}</span>{" "}
                            {area.body}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </PhoneFold>
                  <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                    {track.stack.map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </p>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
