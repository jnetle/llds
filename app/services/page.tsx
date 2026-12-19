'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import { ARCH, ARCH_BASELINE, ARCH_OUTER, ArchGlyphDefs, LL_GLYPH_ID } from '@/components/ArchGlyph';
import { HeroImage } from '@/components/ui/HeroImage';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { Grid } from '@/components/ui/Grid';
import { Section } from '@/components/ui/Section';
import { img } from '@/lib/img';
import { brand, color, motion, mutedOpacity, text } from '@/lib/tokens';

/**
 * A photograph on this page. No `src` renders a labelled slot instead: the brief asks for shots the studio does not
 * have yet (framing underway, the designer on site, selections on the table), and stock people standing in for the
 * designer would read as her. Upload the shot to R2 and set `src` to switch a slot to the photograph.
 */
type Photo = { src?: string; alt: string; caption: string; aspect: string };

const project = (key: string) => img(`projects/${key}`);

type Door = {
  id: string;
  numeral: string;
  name: string;
  /** The pinned bar's label below 1025px, where the three full names do not fit beside the mark. */
  short: string;
  tagline: string;
  body: string;
  help: string[];
  /** Opening photograph, beside the copy. */
  lead: Photo & { src: string };
  /** Which side the lead sits on, so consecutive doors alternate. */
  leadSide: 'left' | 'right';
  /** A full-bleed frame, between the list and the story, for the doors that have one wide enough. */
  band?: Photo;
  /** Three captioned frames that tell the story of the service at a glance. */
  story: [Photo, Photo, Photo];
};

const DOORS: Door[] = [
  {
    id: 'new-construction',
    numeral: 'I',
    name: 'New Home Construction',
    short: 'New Build',
    tagline: 'A cohesive home starts long before construction begins.',
    body: 'Building a custom home involves countless decisions that shape both how it looks and how it lives. We work alongside homeowners, architects, and builders to develop a cohesive design, refine the details, and make selections that complement the home as a whole. From early planning through construction, we bring a consistent design vision to every stage.',
    help: [
      'Review architectural plans and refine interior layouts',
      'Develop cohesive designs throughout the home',
      'Design kitchens, baths, cabinetry, and built-ins',
      'Select interior and exterior materials and finishes',
      'Specify lighting, plumbing fixtures, and hardware',
      'Create detailed plans to communicate the design',
      'Coordinate design details with your building team'
    ],
    lead: {
      src: project('conifer-modern-tudor/stair-hall-window-wall-chandelier-2691.jpg'),
      alt: 'The Conifer stair hall, two storeys of black-framed glass on the landing under a chandelier',
      caption: 'Conifer Modern Tudor — Augusta',
      aspect: '3/4'
    },
    leadSide: 'right',
    story: [
      { alt: '', caption: 'On paper — reviewing plans', aspect: '4/5' },
      { alt: '', caption: 'Underway — on site with the builder', aspect: '4/5' },
      {
        src: project('mccormick-modern-escape/rear-elevation-over-pool-3223.jpg'),
        alt: 'The Modern Escape from the far side of the pool, the screened porch and deck along the rear of the house',
        caption: 'Finished — Modern Escape, McCormick',
        aspect: '4/5'
      }
    ]
  },
  {
    id: 'renovations',
    numeral: 'II',
    name: 'Renovations',
    short: 'Renovations',
    tagline: 'A fresh perspective on the home you already have.',
    body: 'Whether reimagining a kitchen, redesigning a primary suite, or renovating multiple spaces, we begin by understanding how you live and what you want to change. We develop thoughtful layouts, create a cohesive design, and coordinate the design details and selections with your contractor, bringing a clear vision to life.',
    help: [
      'Evaluate existing spaces and identify opportunities',
      'Reimagine layouts for better function and flow',
      'Develop a cohesive design tailored to your home',
      'Select materials, finishes, fixtures, and lighting',
      'Create detailed plans to communicate the design',
      'Coordinate design details with your contractor',
      'Oversee design continuity throughout construction'
    ],
    lead: {
      src: project('heatherstone-kitchen/kitchen-island-pendants-wide-8020.jpg'),
      alt: 'The Heatherstone kitchen in full, a warm stained-wood island beneath glass pendants',
      caption: 'Heatherstone Kitchen — Martinez',
      aspect: '3/4'
    },
    leadSide: 'left',
    band: {
      src: project('aiken-homestead/tub-brass-faucet-dog-wide-009.jpg'),
      alt: 'The homeowners’ dog resting its paws on the rim of the freestanding tub in the Aiken Homestead bathroom',
      caption: 'Aiken Homestead — primary bathroom',
      aspect: '7/3'
    },
    story: [
      { alt: '', caption: 'Before — the room as we found it', aspect: '4/5' },
      {
        src: project('heathwood-house/bath-tub-vanity-wide-6580.jpg'),
        alt: 'The Heathwood House primary bath in full, freestanding tub and vanity',
        caption: 'Primary suite — Heathwood House',
        aspect: '4/5'
      },
      {
        src: project('two-mile-house/kitchen-range-island-flowers.jpg'),
        alt: 'Range and island in the Two Mile House kitchen, with cut flowers on the counter',
        caption: 'Kitchen — Two Mile House',
        aspect: '4/5'
      }
    ]
  },
  {
    id: 'interior-design',
    numeral: 'III',
    name: 'Full Service Interior Design',
    short: 'Interiors',
    tagline: 'The finishing touches. And everything in between.',
    body: 'A beautifully designed home goes beyond its architecture and finishes. We create thoughtfully furnished interiors that feel cohesive, personal, and complete. From furniture and custom window treatments to lighting, art, and accessories, we handle the sourcing, purchasing, and installation details, bringing every element together into a finished space that reflects how you live and is ready to enjoy.',
    help: [
      'Develop cohesive furniture layouts and room designs',
      'Select furniture, rugs, and decorative lighting',
      'Design custom window treatments and soft furnishings',
      'Source artwork, accessories, and finishing details',
      'Manage purchasing, ordering, and vendor coordination',
      'Coordinate delivery, installation, and styling',
      'Bring every detail together for a finished, move-in-ready space'
    ],
    lead: {
      src: project('mccormick-modern-escape/living-room-vaulted-sliders-3236.jpg'),
      alt: 'The Modern Escape living room the width of the house, a linen sectional under the vaulted ceiling',
      caption: 'Modern Escape — McCormick',
      aspect: '4/5'
    },
    leadSide: 'right',
    story: [
      { alt: '', caption: 'Selections — fabrics, finishes, and samples', aspect: '4/5' },
      {
        src: project('conifer-modern-tudor/powder-room-sage-vanity-2680.jpg'),
        alt: 'The colour-drenched powder room beneath the Conifer stair, sage walls and vanity',
        caption: 'Powder room — Conifer Modern Tudor',
        aspect: '4/5'
      },
      {
        src: project('mccormick-modern-escape/deck-into-screened-porch-3234.jpg'),
        alt: 'The deck of the Modern Escape at the corner of the screened porch',
        caption: 'Screened porch — Modern Escape',
        aspect: '4/5'
      }
    ]
  }
];

const ARCH_TOP = '9999px 9999px 0 0';

/**
 * Scrolls to a door, leaving room for the sticky nav. Shared by the door cards and the nav. Cancelling the native jump
 * also cancels its focus move, so focus the section by hand — or the next Tab goes back up to the cards.
 */
const goTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: smooth ? 'smooth' : 'auto' });
  el.focus({ preventScroll: true });
  history.replaceState(null, '', '#' + id);
};

function Frame({ photo, sizes, className }: { photo: Photo; sizes: string; className?: string }) {
  return (
    <figure className={`m-0 ${className ?? ''}`}>
      <div style={{ position: 'relative', aspectRatio: photo.aspect, overflow: 'hidden', background: brand.modernTan }}>
        {photo.src ? (
          <Image src={photo.src} alt={photo.alt} fill sizes={sizes} style={{ objectFit: 'cover' }} />
        ) : (
          <div
            className="serif"
            style={{
              position: 'absolute',
              inset: 14,
              border: `1px solid ${color.controlLine}`,
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              fontStyle: 'italic',
              fontSize: 20,
              fontWeight: 300,
              color: color.inkSoft
            }}>
            Photograph to come
          </div>
        )}
      </div>
      <figcaption style={{ ...text.caption, color: color.inkSoft, marginTop: 12 }}>{photo.caption}</figcaption>
    </figure>
  );
}

function DoorSection({ door, index }: { door: Door; index: number }) {
  const copy = (
    <div>
      <p
        className="serif"
        style={{
          fontSize: 'clamp(26px, 2.6vw, 38px)',
          fontWeight: 300,
          fontStyle: 'italic',
          lineHeight: 1.25,
          margin: '0 0 28px',
          maxWidth: '22ch',
          textWrap: 'balance'
        }}>
        {door.tagline}
      </p>
      <p style={{ ...text.body, maxWidth: '54ch', margin: 0 }}>{door.body}</p>
    </div>
  );
  // Copy always comes first in the markup, so phones read every door text-first; `order` only flips the desktop row.
  const lead = (
    <Frame
      photo={door.lead}
      sizes="(max-width: 600px) 100vw, (max-width: 1024px) 440px, 40vw"
      // Tablets stack the row; uncapped, a portrait lead ran ~1.5 screens tall there. Same cap as the door cards.
      className={`sm:max-w-[440px] lg:max-w-none ${door.leadSide === 'left' ? 'lg:order-first' : ''}`}
    />
  );

  return (
    <Section
      as="article"
      id={door.id}
      aria-labelledby={`${door.id}-title`}
      // Focus target for `goTo` only, not a control, so no ring.
      tabIndex={-1}
      padY="sm"
      style={{
        outline: 'none',
        scrollMarginTop: 70,
        background: index % 2 ? 'rgba(31,58,50,0.04)' : undefined
      }}>
      {/* Title row: the numeral echoes the door card the reader came through. */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 'clamp(18px, 3vw, 44px)', marginBottom: 64, flexWrap: 'wrap' }}>
        <span
          aria-hidden
          className="serif"
          style={{ fontSize: 'clamp(64px, 8vw, 128px)', fontWeight: 300, fontStyle: 'italic', lineHeight: 0.8, opacity: 0.45 }}>
          {door.numeral}
        </span>
        <div>
          <Eyebrow style={{ marginBottom: 14 }}>— Door {door.numeral}</Eyebrow>
          <h2
            id={`${door.id}-title`}
            className="serif"
            style={{
              fontSize: 'clamp(44px, 6vw, 96px)',
              fontWeight: 300,
              lineHeight: 0.95,
              letterSpacing: '-0.018em',
              textTransform: 'uppercase',
              margin: 0,
              textWrap: 'balance'
            }}>
            {door.name}
          </h2>
        </div>
      </div>

      <Grid cols={door.leadSide === 'right' ? '1.1fr 0.9fr' : '0.9fr 1.1fr'} gap={90} alignItems="center">
        {copy}
        {lead}
      </Grid>

      {/* How we help — numbered so seven items scan as a set, not a wall of text. */}
      <div style={{ marginTop: 96 }}>
        <h3 className="micro" style={{ marginBottom: 28, marginTop: 0, letterSpacing: '0.22em' }}>
          How we help
        </h3>
        <Grid as="ol" cols="repeat(2, 1fr)" columnGap={80} rowGap={0} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {door.help.map((item, i) => (
            <li
              key={item}
              style={{
                ...text.body,
                display: 'grid',
                gridTemplateColumns: '44px 1fr',
                alignItems: 'baseline',
                padding: '18px 0',
                borderTop: `1px solid ${color.hairline}`
              }}>
              <span className="serif" aria-hidden style={{ fontStyle: 'italic', fontSize: 22, opacity: mutedOpacity }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              {item}
            </li>
          ))}
        </Grid>
      </div>

      {door.band && (
        <div style={{ marginTop: 96 }}>
          <Frame photo={door.band} sizes="100vw" />
        </div>
      )}

      {/* The story in three frames. The middle one drops, so the row reads as a sequence rather than a grid. */}
      <Grid cols={{ d: 'repeat(3, 1fr)', t: 'repeat(3, 1fr)', m: '1fr' }} gap={28} alignItems="start" style={{ marginTop: 96 }}>
        {door.story.map((photo, i) => (
          <Frame
            key={photo.caption}
            photo={photo}
            sizes="(max-width: 600px) 100vw, 30vw"
            className={i === 1 ? 'lg:mt-[72px]' : undefined}
          />
        ))}
      </Grid>

      <div style={{ marginTop: 72, display: 'flex', gap: 36, flexWrap: 'wrap' }}>
        <Link href="/projects" className="micro quick-link" style={{ opacity: 1 }}>
          View our work →
        </Link>
        <Link href="/inquire" className="micro quick-link" style={{ opacity: 1 }}>
          Start your project →
        </Link>
      </div>
    </Section>
  );
}

export default function ServicesPage() {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const dispatch = (hidden: boolean) => window.dispatchEvent(new CustomEvent('globalHeader:setHidden', { detail: { hidden } }));
    const io = new IntersectionObserver(
      ([entry]) => {
        const isStuck = !entry.isIntersecting;
        setStuck(isStuck);
        dispatch(isStuck);
      },
      // Negative top margin trips the "stuck" state ~90px early. The first quick link scrolls to `section - 70px`, which
      // would otherwise leave the sentinel just inside the viewport and keep the global header visible.
      // The huge bottom margin counts everything below the fold as "not yet pinned". The sentinel now starts below the
      // fold (under the doors), and an observer only reports crossings: with a plain viewport root the page loaded with
      // the site header hidden, and a jump past the sentinel (a #hash load, scroll restore) never registered as pinned.
      { threshold: 0, rootMargin: '-90px 0px 100000px 0px' }
    );
    io.observe(node);
    return () => {
      io.disconnect();
      dispatch(false);
    };
  }, []);

  return (
    <>
      {/* Hero — raw <section>: full-bleed, absolute-positioned content. */}
      <section style={{ position: 'relative', height: 'min(72vh, 720px)', overflow: 'hidden' }}>
        <HeroImage
          src={project('riverclub-kitchen/open-plan-living-room-kitchen-3306.jpg')}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          style={{ objectFit: 'cover', filter: 'brightness(0.82)' }}
        />
        <div
          className="hero-scrim"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.08) 38%, rgba(0,0,0,0.6) 100%)'
          }}
        />
        <div
          className="hero-scrim"
          style={{
            position: 'absolute',
            inset: 0,
            padding: '0 8vw 72px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            color: color.bg
          }}>
          <h1
            className="serif"
            style={{
              fontSize: 'clamp(56px, 8vw, 128px)',
              lineHeight: 0.95,
              fontWeight: 300,
              letterSpacing: '-0.018em',
              textTransform: 'uppercase',
              margin: 0
            }}>
            Services
          </h1>
          <p
            className="serif"
            style={{ fontSize: 'clamp(22px, 2.4vw, 32px)', fontWeight: 300, fontStyle: 'italic', margin: '18px 0 0', maxWidth: '32ch' }}>
            Three doors into a Laurel Leaf home.
          </p>
        </div>
      </section>

      {/* The doors — three ways in, each an anchor to its section below. Desktop gets the arched cards; below 1025px three
          of them stacked ran ~1.5 screens before any content, so phones and tablets get a list with the arch as a thumbnail. */}
      <Section padY="sm" aria-label="Our services">
        <ul className="lg:hidden" style={{ listStyle: 'none', padding: 0, margin: 0, borderTop: `1px solid ${color.hairline}` }}>
          {DOORS.map(door => (
            <li key={door.id} style={{ borderBottom: `1px solid ${color.hairline}` }}>
              <a
                href={'#' + door.id}
                onClick={e => goTo(e, door.id)}
                className="service-door"
                // Inline display: globals.css gives every phone-width link an unlayered `display: inline-flex`.
                style={{
                  display: 'grid',
                  gridTemplateColumns: '76px 1fr auto',
                  alignItems: 'center',
                  gap: 18,
                  padding: '18px 0',
                  color: color.ink
                }}>
                <span style={{ display: 'block', padding: 4, border: `1px solid ${color.controlLine}`, borderRadius: ARCH_TOP }}>
                  <span
                    style={{
                      display: 'block',
                      position: 'relative',
                      aspectRatio: '4/5',
                      overflow: 'hidden',
                      borderRadius: ARCH_TOP,
                      background: brand.modernTan
                    }}>
                    <Image src={door.lead.src} alt="" fill sizes="76px" className="service-door__img" style={{ objectFit: 'cover' }} />
                  </span>
                </span>
                <span style={{ display: 'block' }}>
                  <span
                    className="serif"
                    style={{
                      display: 'block',
                      fontSize: 22,
                      fontWeight: 300,
                      lineHeight: 1.1,
                      textTransform: 'uppercase',
                      textWrap: 'balance'
                    }}>
                    <em aria-hidden style={{ fontWeight: 300, textTransform: 'none', opacity: mutedOpacity, marginRight: 10 }}>
                      {door.numeral}
                    </em>
                    {door.name}
                  </span>
                  <span style={{ ...text.caption, display: 'block', color: color.inkSoft, marginTop: 6 }}>{door.tagline}</span>
                </span>
                <span aria-hidden className="serif" style={{ fontSize: 22, opacity: mutedOpacity }}>
                  ↓
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden lg:block">
          <Grid as="ul" cols="repeat(3, 1fr)" gap={28} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {DOORS.map(door => (
              <li key={door.id}>
                <a
                  href={'#' + door.id}
                  onClick={e => goTo(e, door.id)}
                  className="service-door"
                  style={{
                    display: 'block',
                    color: color.bg,
                    // The logo's window: an outline arch around the photo's arch, both standing on one baseline. An oversized
                    // radius resolves to a true semicircle at any width, and the two arcs stay concentric.
                    padding: 8,
                    border: `1px solid ${color.controlLine}`,
                    borderRadius: ARCH_TOP
                  }}>
                  <div
                    className="aspect-[3/4]"
                    style={{ position: 'relative', overflow: 'hidden', background: brand.modernTan, borderRadius: ARCH_TOP }}>
                    <Image src={door.lead.src} alt="" fill sizes="30vw" className="service-door__img" style={{ objectFit: 'cover' }} />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(180deg, rgba(0,0,0,0.05) 40%, rgba(0,0,0,0.62) 100%)'
                      }}
                    />
                    <div style={{ position: 'absolute', inset: 'auto 0 0 0', padding: 'clamp(22px, 2.4vw, 36px)' }}>
                      <span className="serif" aria-hidden style={{ fontSize: 40, fontStyle: 'italic', fontWeight: 300, lineHeight: 1 }}>
                        {door.numeral}
                      </span>
                      <span
                        className="serif"
                        style={{
                          display: 'block',
                          fontSize: 'clamp(28px, 2.4vw, 38px)',
                          fontWeight: 300,
                          lineHeight: 1.05,
                          textTransform: 'uppercase',
                          margin: '14px 0 12px',
                          textWrap: 'balance'
                        }}>
                        {door.name}
                      </span>
                      <span className="micro-sm service-door__enter">Enter →</span>
                    </div>
                  </div>
                </a>
              </li>
            ))}
          </Grid>
        </div>
      </Section>

      {/* Sentinel: flips when the door nav reaches the top */}
      <div ref={sentinelRef} aria-hidden style={{ height: 1 }} />

      {/* Door nav — raw <nav>: sticky, so every door stays one click away. */}
      <nav
        aria-label="Services"
        className="flex items-center gap-[12px] px-[24px] py-[18px] sm:block sm:px-[8vw]"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          background: stuck ? 'rgba(244,241,234,0.97)' : 'rgba(244,241,234,0.92)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${stuck ? color.inkSoft : color.hairline}`,
          boxShadow: stuck ? '0 6px 24px rgba(31,58,50,0.06)' : 'none',
          transition: `background ${motion.durFast} ease, border-color ${motion.durFast} ease, box-shadow ${motion.durFast} ease`
        }}>
        {/* The global header hides while this bar is pinned, so the monogram carries the brand — and the way home — in its place. */}
        <ArchGlyphDefs />
        <Link
          href="/"
          aria-label="Laurel Leaf Design Studio — home"
          aria-hidden={!stuck}
          tabIndex={stuck ? undefined : -1}
          // Phones collapse it while hidden so the links don't start after an empty gap; from 601px it sits outside the row.
          // `!` because globals.css gives every phone-width `a` an unlayered `display: inline-flex`, which beats a plain utility.
          className={`${stuck ? '' : 'max-sm:hidden!'} shrink-0 sm:absolute sm:top-1/2 sm:left-[8vw] sm:-translate-y-1/2`}
          style={{
            color: color.ink,
            opacity: stuck ? 1 : 0,
            pointerEvents: stuck ? undefined : 'none',
            transition: `opacity ${motion.durMed} ${motion.ease}`
          }}>
          {/* The arched-window mark, static: CoverPanel's arch strokes and baseline (same artwork coordinates) around the LL
              pair, in one color. Non-scaling strokes, because the artwork's 10-unit line is a fraction of a pixel here. */}
          <svg
            viewBox="100 100 958 1300"
            className="h-[32px] w-auto sm:h-[40px]"
            fill="currentColor"
            style={{ display: 'block' }}
            aria-hidden>
            <g fill="none" stroke="currentColor" strokeWidth={1}>
              <path d={ARCH_BASELINE} vectorEffect="non-scaling-stroke" />
              <path d={ARCH_OUTER} vectorEffect="non-scaling-stroke" />
              <path d={ARCH} vectorEffect="non-scaling-stroke" />
            </g>
            <use href={`#${LL_GLYPH_ID}`} transform="translate(117,173)" />
            <use href={`#${LL_GLYPH_ID}`} />
          </svg>
        </Link>
        {/* No scroll container at any width: the labels are sized to fit, and if a screen is ever narrower still, a label
            wraps onto two lines rather than hiding behind a scrollbar. */}
        <ul className="flex min-w-0 flex-1 list-none items-center justify-between gap-[12px] sm:justify-center sm:gap-[22px] sm:px-[44px] lg:flex-wrap lg:gap-[36px]">
          {DOORS.map((door, i) => (
            <Fragment key={door.id}>
              {i > 0 && (
                <li aria-hidden className="shrink-0 serif max-sm:hidden" style={{ opacity: 0.4 }}>
                  ·
                </li>
              )}
              <li className="min-w-0">
                <a
                  href={'#' + door.id}
                  className="micro-sm quick-link text-center max-sm:tracking-[0.12em]!"
                  onClick={e => goTo(e, door.id)}>
                  <span className="lg:hidden">{door.short}</span>
                  <span className="hidden lg:inline">{door.name}</span>
                </a>
              </li>
            </Fragment>
          ))}
        </ul>
      </nav>

      {DOORS.map((door, i) => (
        <DoorSection key={door.id} door={door} index={i} />
      ))}

      {/* CTA */}
      <Section padTop="md" padBottom="xl" style={{ textAlign: 'center', borderTop: `1px solid ${color.hairline}` }}>
        <div className="serif" style={{ fontSize: 'clamp(20px, 2vw, 28px)', fontStyle: 'italic', fontWeight: 300, marginBottom: 24 }}>
          Whichever door you choose
        </div>
        <h2
          className="serif"
          style={{
            fontSize: 'clamp(40px, 5vw, 72px)',
            fontWeight: 300,
            lineHeight: 1.05,
            letterSpacing: '-0.012em',
            maxWidth: '20ch',
            margin: '0 auto 50px',
            textWrap: 'balance',
            textTransform: 'uppercase'
          }}>
          Thoughtful design, <em style={{ fontWeight: 300, textTransform: 'none' }}>carried through to completion.</em>
        </h2>
        <div style={{ display: 'inline-flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link
            href="/inquire"
            className="micro"
            style={{ padding: '14px 26px', border: `1px solid ${color.ink}`, borderRadius: 100, background: color.ink, color: color.bg }}>
            Start your project
          </Link>
          <Link href="/projects" className="micro" style={{ padding: '14px 26px', border: `1px solid ${color.ink}`, borderRadius: 100 }}>
            View our work
          </Link>
        </div>
      </Section>
    </>
  );
}
