'use client';

import { HeroImage } from '@/components/ui/HeroImage';
import { type ReactNode } from 'react';
import type { ProjectTile } from '@/lib/projects';
import { useCompact } from '@/hooks/useCompact';
import { color, motion } from '@/lib/tokens';
import { GridCell } from './GridCell';

// Placeholder pending real photography — migrates to shared/home-hero.jpg on R2.
// w=2400 matches the compression ceiling in AGENTS.md; oversizing only doubles what the optimizer fetches.
const HERO_IMAGE = 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=2400&q=80';

type HeroGridProps = {
  projects: ProjectTile[];
  /** Rendered between the lead and row 2 — the studio statement, in practice. */
  interlude?: ReactNode;
  /** Hold the lead still under the cover panel, which turns the panel's rise into a reveal rather than a scroll-away. */
  pinnedLead?: boolean;
  /** Reserve the scroll the panel rides up through. Only while it is mounted, or it becomes a dead viewport. */
  coverStage?: boolean;
};

// A `top: 0` sticky child of 100svh stays pinned for (stage − 100svh), so 235svh holds the lead for 135svh: 100
// under the lifting panel, then a 35svh solo beat before it releases.
const COVER_STAGE = '235svh';

// The same stage minus the panel's viewport: the 35svh solo beat on its own.
const SOLO_STAGE = '135svh';

/** The scroll room the lead is pinned against. Renders nothing when unpinned. */
function Stage({ active, height, children }: { active: boolean; height: string; children: ReactNode }) {
  if (!active) return <>{children}</>;
  return <div style={{ position: 'relative', height }}>{children}</div>;
}

/** The lead image. Not a GridCell — it belongs to no project, so no caption, click-through or hover state. */
function HeroLead() {
  return (
    // `loading="eager"` + `fetchPriority="high"` rather than Next 16's `preload`. React 19 still emits a preload
    // link for any eager high-priority image; what this avoids is Next emitting a second, competing one.
    <HeroImage
      src={HERO_IMAGE}
      alt="A Laurel Leaf Design Studio interior"
      fill
      loading="eager"
      fetchPriority="high"
      sizes="100vw"
      style={{ objectFit: 'cover' }}
      draggable={false}
    />
  );
}

/** Two project rows sit beneath the lead image. */
const HERO_ROW_SIZE = 2;

/**
 * How many projects this grid consumes off the top of the list. Exported because the section below it on the home
 * page is called "More from the studio" — it hands itself the projects the hero did *not* show, and a literal `4`
 * in two files would drift the first time a row changes width.
 */
export const HERO_PROJECT_COUNT = HERO_ROW_SIZE * 2;

export function HeroGrid({ projects, pinnedLead = false, coverStage = false, interlude }: HeroGridProps) {
  const isCompact = useCompact();

  // The lead shows HERO_IMAGE rather than a project, so the rows start from the top of the list.
  const row2 = projects.slice(0, HERO_ROW_SIZE);
  const row3 = projects.slice(HERO_ROW_SIZE, HERO_PROJECT_COUNT);

  const dividerColor = 'var(--divider-color)';
  const dividerThickness = 1;

  const vDiv = (
    <div
      className="hero-divider"
      style={{
        position: 'absolute',
        left: '50%',
        top: 0,
        bottom: 0,
        width: dividerThickness,
        background: dividerColor,
        zIndex: 5,
        transform: 'translateX(-50%)'
      }}
    />
  );

  return (
    <section data-no-reveal style={{ position: 'relative', width: '100%' }}>
      {/* The lead — full width, and the cover panel's backdrop when `pinnedLead`
          is set. One image rather than two tiles so the arch window frames a
          single picture instead of straddling a centre divider. svh when pinned
          so it matches the cover panel exactly on mobile, where vh ignores the
          browser chrome. zIndex is declared rather than left to paint order —
          the lead is sticky (so it paints in the positioned layer) and comes
          after <CoverPanel /> in the DOM, so without it the stacking would rest
          on the panel's z-45 happening to beat `auto`. */}
      <Stage active={pinnedLead} height={coverStage ? COVER_STAGE : SOLO_STAGE}>
        <div
          style={{
            position: pinnedLead ? 'sticky' : 'relative',
            top: pinnedLead ? 0 : undefined,
            zIndex: pinnedLead ? 0 : undefined,
            height: pinnedLead ? '100svh' : isCompact ? '60vh' : '100vh',
            width: '100%',
            overflow: 'hidden',
            background: color.bg
          }}>
          <HeroLead />
          <div
            aria-hidden={coverStage}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 12,
              pointerEvents: 'none',
              opacity: coverStage ? 0 : 1,
              transform: coverStage ? 'translateY(14px)' : 'translateY(0)',
              transition: `opacity ${motion.durMed} ${motion.ease}, transform ${motion.durMed} ${motion.ease}`
            }}>
            <div
              aria-hidden
              className="hero-scrim"
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'radial-gradient(112% 96% at 0% 100%, rgba(15, 26, 43, 0.42) 0%, rgba(15, 26, 43, 0.36) 28%, rgba(15, 26, 43, 0.17) 50%, rgba(15, 26, 43, 0) 74%), linear-gradient(to top, rgba(15, 26, 43, 0.1) 0%, rgba(15, 26, 43, 0) 22%), linear-gradient(to left, rgba(15, 26, 43, 0.1) 0%, rgba(15, 26, 43, 0) 28%)'
              }}
            />
            <div
              className="hero-scrim"
              style={{
                position: 'absolute',
                left: isCompact ? 20 : 36,
                bottom: isCompact ? 20 : 32,
                color: color.bg,
                maxWidth: 'min(560px, 84vw)',
                textShadow: '0 2px 18px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.55)'
              }}>
              <p
                className="micro-sm"
                style={{
                  margin: 0,
                  opacity: 0.98,
                  marginBottom: 8
                }}>
                From concept to completion
              </p>
              <p
                className="serif"
                style={{
                  margin: 0,
                  fontSize: 'clamp(20px, 2.1vw, 34px)',
                  lineHeight: 1.16,
                  fontWeight: 300,
                  letterSpacing: '-0.01em',
                  textWrap: 'balance'
                }}>
                Residential design for homes with lasting character.
              </p>
            </div>
          </div>
        </div>
      </Stage>

      {interlude}

      {/* Row 2 */}
      <div
        style={{
          position: 'relative',
          height: isCompact ? 'auto' : '100vh',
          width: '100%',
          display: 'grid',
          gridTemplateColumns: isCompact ? '1fr' : '1fr 1fr',
          gridAutoRows: isCompact ? '60vh' : undefined,
          overflow: 'hidden'
        }}>
        {row2.map(p => (
          <GridCell key={p.slug} project={p} />
        ))}
        {!isCompact && vDiv}
      </div>

      {/* Row 3 */}
      <div
        style={{
          position: 'relative',
          height: isCompact ? 'auto' : '100vh',
          width: '100%',
          display: 'grid',
          gridTemplateColumns: isCompact ? '1fr' : '1fr 1fr',
          gridAutoRows: isCompact ? '60vh' : undefined,
          overflow: 'hidden'
        }}>
        {row3.map(p => (
          <GridCell key={p.slug} project={p} />
        ))}
        {!isCompact && vDiv}

        <div
          style={{
            position: 'absolute',
            bottom: 24,
            right: 36,
            zIndex: 20,
            color: color.bg,
            mixBlendMode: 'difference',
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}>
          <span className="micro-sm">Continue</span>
          <div
            style={{
              width: 28,
              height: 1,
              background: color.bg,
              position: 'relative',
              overflow: 'hidden'
            }}>
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: '40%',
                background: color.bg,
                animation: 'scroll-indic 2.4s ease-in-out infinite'
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
