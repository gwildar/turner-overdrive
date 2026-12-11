import { navigate } from "../navigate.js";
import { getApp, renderScreen, inAppLink, ISSUES_URL } from "./_app.js";
import { version } from "../../package.json";
import { byId } from "../dom.js";

export function renderAboutScreen() {
  renderScreen(() => {
    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        <header class="p-4 border-b border-wh-border">
          <div class="flex justify-between items-center max-w-2xl mx-auto">
            <button id="back-btn" class="text-sm text-wh-muted hover:text-wh-accent transition-colors">&larr; Back</button>
            <h1 class="text-2xl font-bold text-wh-accent text-center">About</h1>
            <div></div>
          </div>
        </header>
  
        <main class="flex-1 p-4 max-w-2xl mx-auto w-full space-y-6">
          <div class="bg-wh-surface rounded-lg border border-wh-border p-4 space-y-3">
            <div class="flex items-baseline justify-between gap-2">
              <h2 class="text-lg font-bold text-wh-text">Turner Overdrive</h2>
              <span id="app-version" class="text-xs text-wh-muted">Version ${version}</span>
            </div>
            <p class="text-wh-muted text-sm">
              A game-day companion for Warhammer: The Old World. Import your army list from Old World Builder and the app gives you a phase-by-phase guide to your army — showing the special rules, spells, magic items, and combat stats that matter at each step of the turn.
            </p>
            <p class="text-wh-muted text-sm">
              No more flipping through the book mid-game. Everything relevant to the current phase surfaces automatically, for both your turn and your opponent's.
            </p>
            <p class="text-wh-muted text-sm">
              This is a free resource. No profit is being made from this site.
            </p>
          </div>
  
          <div class="bg-wh-surface rounded-lg border border-wh-border p-4 space-y-3">
            <h2 class="text-lg font-bold text-wh-text">Acknowledgements</h2>
            <p class="text-wh-muted text-sm">
              Army list parsing is powered by
              <a href="https://old-world-builder.com" target="_blank" rel="noopener noreferrer"
                class="text-wh-accent hover:underline">Old World Builder</a>.
              Thank you to the Old World Builder team for making such a fantastic tool for the community.
            </p>
            <p class="text-wh-muted text-sm">
              Huge thanks to <a href="https://tow.whfb.app" target="_blank" rel="noopener noreferrer"
                class="text-wh-accent hover:underline">Warhammer: The Old World Online Rules Index</a> for their excellent resource as well.
            </p>
            <p class="text-wh-muted text-sm">
              Thanks also to <a href="https://oldworldrankings.com/army_lists" target="_blank" rel="noopener noreferrer"
                class="text-wh-accent hover:underline">Old World Rankings</a>, whose published army lists help test the app against real armies.
            </p>
            <p class="text-wh-muted text-sm">
              And thank you to <a href="https://www.squarebased.com/" target="_blank" rel="noopener noreferrer"
                class="text-wh-accent hover:underline">Square Based</a> for the Renegade rules, which keep the Legacy armies on the table.
            </p>
          </div>
  
          <div class="bg-wh-surface rounded-lg border border-wh-border p-4 space-y-3">
            <h2 class="text-lg font-bold text-wh-text">A note on rules</h2>
            <p class="text-wh-muted text-sm">
              This app shortens some rules for brevity. For the exact wording, use the <a href="https://tow.whfb.app" target="_blank" rel="noopener noreferrer"
                class="text-wh-accent hover:underline">Warhammer: The Old World Online Rules Index</a>.
            </p>
          
          </div>
  
          <div class="bg-wh-surface rounded-lg border border-wh-border p-4 space-y-3">
            <h2 class="text-lg font-bold text-wh-text">Feedback &amp; bugs</h2>
            <p class="text-wh-muted text-sm">
              Found a missing rule, wrong stat, or broken army? Tell me.
            </p>
            <a href="/feedback" id="about-feedback-link"
              class="inline-block text-sm text-wh-accent hover:underline">Send feedback &rarr;</a>
            <p class="text-wh-muted text-sm">
              Have a GitHub account? Open an issue.
            </p>
            <a href="${ISSUES_URL}" target="_blank" rel="noopener noreferrer"
              class="inline-block text-sm text-wh-accent hover:underline">github.com/gwildar/turner-overdrive/issues &rarr;</a>
          </div>
  
          <div class="bg-wh-surface rounded-lg border border-wh-border p-4 space-y-3">
            <h2 class="text-lg font-bold text-wh-text">Disclaimer</h2>
            <p class="text-wh-muted text-sm">
              This web site is completely unofficial and in no way endorsed by Games Workshop Limited.
            </p>
            <p class="text-wh-muted text-xs leading-relaxed">
              Warhammer: the Old World, Citadel, Forge World, Games Workshop, GW, Warhammer,
              the \u2018winged-hammer\u2019 Warhammer logo, the Chaos devices, the Chaos logo, Citadel Device,
              the Double-Headed/Imperial Eagle device, \u2018Eavy Metal, Games Workshop logo, Golden Demon,
              Great Unclean One, the Hammer of Sigmar logo, Horned Rat logo, Keeper of Secrets,
              Khemri, Khorne, Lord of Change, Nurgle, Skaven, the Skaven symbol devices, Slaanesh,
              Tomb Kings, Trio of Warriors, Twin Tailed Comet Logo, Tzeentch, Warhammer Online,
              Warhammer World logo, White Dwarf, the White Dwarf logo, and all associated logos,
              marks, names, races, race insignia, characters, vehicles, locations, units,
              illustrations and images from the Warhammer world are either \u00AE, TM and/or
              \u00A9 Copyright Games Workshop Ltd 2000-2026, variably registered in the UK and
              other countries around the world. Used without permission. No challenge to their
              status intended. All Rights Reserved to their respective owners.
            </p>
          </div>
        </main>
      </div>
    `;

    byId("back-btn").addEventListener("click", () => {
      navigate("/");
    });
    inAppLink(byId("about-feedback-link"));
  });
}
