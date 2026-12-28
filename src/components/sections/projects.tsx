import { getImageProps } from "next/image";
import { Fold } from "@/components/ui/fold";
import { SectionHeading } from "@/components/ui/section-heading";
import { sectionMeta } from "@/config/site";
import type { SectionCopy, SideProject, UiStrings } from "@/content/types";

/**
 * The product itself, on a plate: a screenshot of the real app in a quiet
 * frame, one shape for every project (16:10; a shorter 2:1 crop of the top
 * on phones, where the plate is full width), with a "demo data" caption
 * where it applies. A phone screen stands upright in the middle.
 */
function Plate({
  shot,
  note,
}: {
  shot: NonNullable<SideProject["shot"]>;
  note: string;
}) {
  const phone = shot.device === "phone";
  // The optimised srcset without the client image component: a plain,
  // lazy <img> needs no JavaScript.
  const { props: img } = getImageProps({
    src: shot.src,
    alt: shot.alt,
    width: shot.width,
    height: shot.height,
    sizes: phone
      ? "(min-width: 48rem) 14vw, 26vw"
      : "(min-width: 90rem) 37rem, (min-width: 48rem) 40vw, 100vw",
  });
  return (
    <figure>
      <div className="plate">
        <div className="relative aspect-[2/1] max-w-full overflow-hidden bg-surface-display md:aspect-[16/10]">
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- getImageProps supplies src, srcSet and alt */}
          <img
            {...img}
            className={
              phone
                ? "absolute top-[7%] left-1/2 h-[125%] w-auto -translate-x-1/2 rounded-[0.9rem] border-[3px] border-ink object-cover object-top"
                : "size-full object-cover object-top-left"
            }
          />
        </div>
      </div>
      {shot.demo ? (
        <figcaption className="mt-2 text-sm text-ink-soft">{note}</figcaption>
      ) : null}
    </figure>
  );
}

/** A link that leaves the site: the live product, or its source. */
function ProjectLink({
  href,
  label,
  name,
}: {
  href: string;
  label: string;
  name: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="group/link inline-flex min-h-11 items-center font-semibold underline decoration-control underline-offset-4 hover:decoration-ink"
    >
      {label}
      <span className="sr-only">: {name}</span>
      <span
        aria-hidden="true"
        className="ml-1 inline-block transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
      >
        ↗
      </span>
    </a>
  );
}

interface ProjectsProps {
  projects: readonly SideProject[];
  copy: SectionCopy;
  ui: UiStrings["projects"];
}

/**
 * Live work as a column of plates with their notes: the screenshot is the
 * evidence, the name and one line say what it is and what I did, links open
 * the real thing, and how it is built is a tap away. Titles stay below the section heading's size.
 */
export function Projects({ projects, copy, ui }: ProjectsProps) {
  const meta = sectionMeta("projects");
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

        <ul className="border-t border-graticule">
          {projects.map((project) => (
            <li
              key={project.id}
              className="group pen-row grid gap-6 border-b border-graticule py-8 md:grid-cols-12 md:gap-10 md:py-14"
            >
              <div className="md:col-span-5">
                {project.shot && project.site ? (
                  // The picture opens the site too: a bigger target for a
                  // thumb. The text link below is the keyboard's way in.
                  <a
                    href={project.site}
                    target="_blank"
                    rel="noopener"
                    tabIndex={-1}
                    className="block"
                  >
                    <Plate shot={project.shot} note={ui.shotNote} />
                  </a>
                ) : project.shot ? (
                  <Plate shot={project.shot} note={ui.shotNote} />
                ) : null}
              </div>
              <div className="md:col-span-7 md:pt-1">
                <h3 className="text-xl leading-tight font-extrabold font-expanded md:text-2xl">
                  {project.name}
                </h3>
                {project.status || project.alias || project.year ? (
                  <p className="coord mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {project.status ? <span>{project.status}</span> : null}
                    {project.alias && project.alias !== project.name ? (
                      <span>{project.alias}</span>
                    ) : null}
                    {project.year ? <span>{project.year}</span> : null}
                  </p>
                ) : null}
                <p className="mt-4 max-w-[40rem] md:text-lg">
                  {project.description}
                </p>
                {project.site || project.href ? (
                  <p className="mt-3 flex flex-wrap gap-x-6">
                    {project.site ? (
                      <ProjectLink
                        href={project.site}
                        label={ui.visit}
                        name={project.name}
                      />
                    ) : null}
                    {project.href ? (
                      <ProjectLink
                        href={project.href}
                        label="GitHub"
                        name={project.name}
                      />
                    ) : null}
                  </p>
                ) : null}
                {project.details.length > 0 ? (
                  <Fold
                    className="mt-5 max-w-[40rem]"
                    summaryClassName="border-y border-graticule py-3 text-sm font-semibold"
                    summary={
                      <span>
                        {ui.details}
                        <span className="sr-only">: {project.name}</span>
                      </span>
                    }
                  >
                    <ul className="bullets mt-3 space-y-1.5 pb-2">
                      {project.details.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  </Fold>
                ) : null}
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                  {project.stack.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
