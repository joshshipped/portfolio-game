import { VIEW_HEIGHT } from './constants'
import { COLORS, FONT_BODY } from './palette'
import type { Decoration, Zone } from './types'

/**
 * Level geometry, plain data. Each zone is a playable rebuild of the matching
 * portfolio section (see ../../DESIGN-TOKENS.md and ../../../portfolio/src) —
 * platforms are the section's real UI elements at their real relative
 * positions, plus small hairline "step" platforms so every jump is makeable
 * (apex ~60 px → vertical steps ≤ 56 px, horizontal gaps ≤ 55 px).
 * Zones are stacked vertically; zone i spans world y in
 * [i * VIEW_HEIGHT, (i + 1) * VIEW_HEIGHT). Spawn points are hand-placed and
 * must never sit inside geometry.
 */

/** Orange middot between skill words, like the portfolio's skills band. */
const middot = (x: number, y: number): Decoration => ({
  kind: 'text',
  x,
  y,
  text: '·',
  font: `500 12px ${FONT_BODY}`,
  color: COLORS.accent,
})

export const zones: Zone[] = [
  {
    id: 'hero',
    name: 'Hero',
    spawn: { x: 233, y: 98 }, // standing on the headline bar
    platforms: [
      { style: 'nav', x: 24, y: 22, w: 432, h: 10, label: '@josh.shipped' },
      { style: 'headline', x: 110, y: 114, w: 260, h: 28, label: '@josh.shipped' },
      // steps flanking the subtitle — the way back up to the headline
      { style: 'rule', x: 60, y: 170, w: 40, h: 6 },
      {
        style: 'text',
        x: 140,
        y: 170,
        w: 200,
        h: 11,
        label: 'I build things in public: bugs, fixes, and all.',
      },
      { style: 'rule', x: 384, y: 170, w: 40, h: 6 },
      // the hero's centered button pair, exactly like the portfolio
      { style: 'button-primary', x: 150, y: 210, w: 84, h: 18, label: 'See my work' },
      { style: 'button-ghost', x: 248, y: 210, w: 84, h: 18, label: 'Follow along' },
    ],
    decorations: [
      { kind: 'glow', x: 240, y: -10, rx: 190, ry: 80 },
      { kind: 'avatar', x: 240, y: 62, r: 18 },
      {
        kind: 'text',
        x: 240,
        y: 258,
        text: 'SCROLL',
        font: `600 7px ${FONT_BODY}`,
        color: COLORS.inkFaint,
        letterSpacing: 2,
      },
    ],
  },
  {
    id: 'about',
    name: 'About',
    spawn: { x: 100, y: 302 }, // standing on the "Building, on camera." heading
    platforms: [
      {
        style: 'headline',
        x: 36,
        y: 316,
        w: 200,
        h: 20,
        label: 'Building, ',
        labelAccent: 'on camera.',
      },
      {
        style: 'terminal',
        x: 268,
        y: 320,
        w: 176,
        h: 124,
        label: '$ git log --oneline',
        logLines: [
          ['9f3a2c1', 'ship: budget tracker'],
          ['c07b44e', 'fix: chart overflow'],
          ['5d81e9a', 'ship: savings goals'],
          ['2b4f6aa', 'fix: the bug everyone saw'],
          ['e91c03d', 'ship: kanban drag & drop'],
          ['·······', 'next one loading…'],
        ],
      },
      // the two about paragraphs, stair-stepping down and out of the section
      {
        style: 'text',
        x: 36,
        y: 368,
        w: 190,
        h: 9,
        label: "I'm Joshua. I build small, focused web apps",
      },
      {
        style: 'text',
        x: 44,
        y: 404,
        w: 170,
        h: 9,
        label: 'and share the whole process on Instagram:',
      },
      {
        style: 'text',
        x: 36,
        y: 440,
        w: 180,
        h: 9,
        label: 'the plan, the bugs, the fixes, the ship.',
      },
    ],
    decorations: [],
  },
  {
    id: 'projects',
    name: 'Projects',
    spawn: { x: 80, y: 572 }, // standing on the "Shipped." heading
    platforms: [
      { style: 'headline', x: 36, y: 586, w: 110, h: 22, label: 'Shipped.' },
      {
        style: 'text',
        x: 270,
        y: 596,
        w: 174,
        h: 9,
        label: 'Built in public — watch the next one happen.',
      },
      // featured card spans both grid columns, like the portfolio
      {
        style: 'card',
        x: 36,
        y: 634,
        w: 408,
        h: 64,
        label: 'Budget Tracker',
        featured: true,
        image: '/screenshots/budget-tracker.png',
      },
      // narrow edge steps: the climb back from the card row to the featured card
      { style: 'rule', x: 4, y: 676, w: 28, h: 6 },
      { style: 'rule', x: 448, y: 676, w: 28, h: 6 },
      {
        style: 'card',
        x: 36,
        y: 714,
        w: 128,
        h: 80,
        label: 'Expense Dashboard',
        image: '/screenshots/expense-dashboard.png',
      },
      {
        style: 'card',
        x: 176,
        y: 714,
        w: 128,
        h: 80,
        label: 'Kanban Board',
        image: '/screenshots/kanban-board.png',
      },
      {
        style: 'card',
        x: 316,
        y: 714,
        w: 128,
        h: 80,
        label: 'Savings Goals',
        image: '/screenshots/savings-goal.png',
      },
    ],
    decorations: [],
  },
  {
    id: 'skills',
    name: 'Skills',
    spawn: { x: 100, y: 848 }, // standing on the band's top rule
    platforms: [
      // the skills band: two full-width hairlines, broken so you can drop through
      { style: 'rule', x: 36, y: 862, w: 180, h: 4 },
      { style: 'rule', x: 260, y: 862, w: 184, h: 4 },
      { style: 'skill', x: 70, y: 916, w: 34, h: 12, label: 'React' },
      { style: 'skill', x: 240, y: 910, w: 64, h: 12, label: 'TypeScript' },
      { style: 'skill', x: 150, y: 940, w: 44, h: 12, label: 'Next.js' },
      { style: 'skill', x: 330, y: 945, w: 82, h: 12, label: 'Framer Motion' },
      { style: 'skill', x: 120, y: 990, w: 70, h: 12, label: 'Tailwind CSS' },
      { style: 'skill', x: 300, y: 1000, w: 30, h: 12, label: 'Vite' },
      { style: 'rule', x: 36, y: 1030, w: 150, h: 4 },
      { style: 'rule', x: 230, y: 1030, w: 214, h: 4 },
    ],
    decorations: [
      middot(122, 928),
      middot(217, 920),
      middot(315, 933),
      middot(220, 972),
      middot(260, 1000),
      {
        kind: 'text',
        x: 240,
        y: 1054,
        text: 'The stack behind every project on this page.',
        font: `400 8px ${FONT_BODY}`,
        color: COLORS.inkMuted,
      },
    ],
  },
  {
    id: 'contact',
    name: 'Contact',
    spawn: { x: 66, y: 1112 }, // standing on the "Say hi." heading
    platforms: [
      { style: 'headline', x: 36, y: 1126, w: 90, h: 22, label: 'Say hi.' },
      { style: 'text', x: 36, y: 1166, w: 150, h: 9, label: 'Fastest way to reach me:' },
      // social chips from the portfolio's contact row
      { style: 'button-ghost', x: 60, y: 1210, w: 96, h: 16, label: 'Instagram', sublabel: '@josh.shipped' },
      { style: 'button-ghost', x: 200, y: 1226, w: 84, h: 16, label: 'GitHub', sublabel: 'joshshipped' },
      { style: 'button-ghost', x: 320, y: 1210, w: 76, h: 16, label: 'TikTok', sublabel: '@josh.shipped' },
      { style: 'button-ghost', x: 140, y: 1266, w: 90, h: 16, label: 'YouTube', sublabel: '@josh.shipped' },
      { style: 'button-ghost', x: 300, y: 1270, w: 72, h: 16, label: 'Email', sublabel: 'hello@…' },
      // footer hairline — broken, so the world exit below stays reachable
      { style: 'rule', x: 36, y: 1320, w: 180, h: 3 },
      { style: 'rule', x: 280, y: 1320, w: 164, h: 3 },
    ],
    decorations: [
      {
        kind: 'text',
        x: 240,
        y: 1338,
        text: '© 2026 @josh.shipped — built in public, obviously.',
        font: `400 7px ${FONT_BODY}`,
        color: COLORS.inkFaint,
      },
    ],
  },
]

export const WORLD_BOTTOM = zones.length * VIEW_HEIGHT
