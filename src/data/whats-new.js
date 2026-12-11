/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Send Feedback`,
    text: `Found a missing rule or a wrong stat? Tap "Send feedback →" at the foot of any screen and tell me, no GitHub account needed. Add your email if you'd like a reply.`,
  },
  {
    title: `Skirmishers by Default`,
    text: `A unit that can take Open Order or Skirmish now starts in Skirmish on the Formations screen.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Options bought for a command model, like a Grail Monk's Blessed Triptych, now count towards a unit's points.`,
  `A rider's own armour save on a mount with none of its own (a Barded Pegasus) is no longer flagged as wasted armour.`,
  `The Charmed Shield shows one shield icon, not two.`,
];
