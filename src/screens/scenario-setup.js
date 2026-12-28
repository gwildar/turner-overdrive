import { hasWindsSetup } from "../core/rules/spendables.js";
import {
  currentGame,
  saveScenarioOptions,
  getScenarioOptions,
} from "../state.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { byId, dataOf } from "../dom.js";
import { screenFrame, screenTitle } from "../widgets/screen.js";

const CONDITIONS = [
  {
    id: "domination",
    name: "Domination",
    description:
      "Score 100–200 VP per controlled board quarter at game end. Quarters determined by Unit Strength.",
  },
  {
    id: "baggageTrains",
    name: "Baggage Trains",
    description:
      "Each player places a supply train. Control yours (100 VP) or destroy the enemy's (250 VP) at game end.",
  },
  {
    id: "strategicLocations",
    name: "Strategic Locations",
    description:
      "30 VP per controlled objective marker at the end of each player's turn.",
    hasCount: true,
  },
  {
    id: "specialFeatures",
    name: "Special Features",
    description:
      "Core unit within 6″, US10+: roll D6 at Start of Turn for a random property. 200 VP if controlling at game end.",
  },
];

/**
 * The Winds of Magic rules: one of them, or none
 * @type {{ id: import("../state/types").ScenarioOptions["winds"], name: string, description: string }[]}
 */
const WINDS = [
  {
    id: "none",
    name: "None",
    description: "Uses the standard Miscast table.",
  },
  {
    id: "channelling",
    name: "Channelling",
    description:
      "Each Wizard has a pool of Channelling dice (Level 1: D3, Level 2: D3+1, Level 3: 2D3, Level 4: 2D3+1), rolled before spells are generated, to spend on extra Casting and Dispel dice, re-rolls and range. Uses the Disastrous Miscast table.",
  },
  {
    id: "ploys",
    name: "Ploys",
    description:
      "Arcane Magic: after spells are generated, each player draws six ploys, or rolls for them. One ploy a phase. Uses the Disastrous Miscast table.",
  },
];

/**
 * A choice of the Winds of Magic rules
 * @param {(typeof WINDS)[number]} choice
 * @param {string} chosen
 */
const windsCard = ({ id, name, description }, chosen) => `
    <label class="flex items-start gap-3 cursor-pointer bg-wh-card border border-wh-border rounded-lg p-3 mb-3">
      <input type="radio" name="winds" value="${id}" class="mt-0.5 accent-wh-purple" ${id === chosen ? "checked" : ""} />
      <div class="flex-1">
        <div class="font-semibold text-wh-text text-sm">${name}</div>
        <div class="text-xs text-wh-muted mt-0.5">${description}</div>
      </div>
    </label>`;

/**
 * A scenario condition's card: a checkbox (with a count of
 * strategic locations for that one)
 * @param {{ id: string, name: string, description: string, hasCount?: boolean }} condition
 * @param {import("../state/types").ScenarioOptions} opts
 */
function renderCard(condition, opts) {
  const checked = condition.hasCount
    ? opts.strategicLocations.enabled
    : /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (opts))[
        condition.id
      ];
  const count = opts.strategicLocations.count;

  return `
    <div class="bg-wh-card border border-wh-border rounded-lg p-3 mb-3">
      <label class="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          id="toggle-${condition.id}"
          class="scenario-toggle mt-0.5 accent-wh-purple"
          ${checked ? "checked" : ""}
        />
        <div class="flex-1">
          <div class="font-semibold text-wh-text text-sm">${condition.name}</div>
          <div class="text-xs text-wh-muted mt-0.5">${condition.description}</div>
          ${
            condition.hasCount
              ? `
            <div id="count-picker" class="${checked ? "" : "hidden"} mt-2">
              <span class="text-xs text-wh-muted mr-1">Markers:</span>
              ${[1, 2, 3, 4, 5, 6]
                .map(
                  (n) => `
                <button
                  type="button"
                  class="count-btn inline-flex items-center justify-center w-7 h-7 text-xs rounded border mr-1
                    ${n === count ? "bg-wh-purple text-white border-wh-purple" : "bg-wh-surface text-wh-muted border-wh-border hover:border-wh-purple hover:text-wh-purple"}"
                  data-count="${n}">${n}</button>
              `,
                )
                .join("")}
            </div>
          `
              : ""
          }
        </div>
      </label>
    </div>
  `;
}

/** @param {string} id */
function isChecked(id) {
  const input = /** @type {HTMLInputElement | null} */ (
    document.getElementById(id)
  );
  return input?.checked ?? false;
}

const ACTIVE = "bg-wh-purple text-white border-wh-purple";
const IDLE =
  "bg-wh-surface text-wh-muted border-wh-border hover:border-wh-purple hover:text-wh-purple";

/**
 * The Strategic Locations count buttons: one lit, the one tapped
 * @param {(count: number) => void} onPick
 */
function bindCountPicker(onPick) {
  const buttons = /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll(".count-btn")
  );
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const count = parseInt(dataOf(btn, "count"), 10);
      onPick(count);
      buttons.forEach((b) => {
        const active = parseInt(dataOf(b, "count"), 10) === count;
        b.className = b.className
          .replace(
            /bg-wh-purple text-white border-wh-purple|bg-wh-surface text-wh-muted border-wh-border hover:border-wh-purple hover:text-wh-purple/g,
            "",
          )
          .trim();
        b.className += ` ${active ? ACTIVE : IDLE}`;
      });
    });
  });
}

/**
 * The options ticked on the screen
 * @param {number} count - Strategic Locations
 * @returns {import("../state/types").ScenarioOptions}
 */
const chosenOptions = (count) => ({
  domination: isChecked("toggle-domination"),
  baggageTrains: isChecked("toggle-baggageTrains"),
  strategicLocations: {
    enabled: isChecked("toggle-strategicLocations"),
    count,
  },
  specialFeatures: isChecked("toggle-specialFeatures"),
  winds:
    WINDS.find(({ id }) =>
      document.querySelector(`[name=winds][value=${id}]:checked`),
    )?.id ?? "none",
});

/**
 * @param {import("../types").Army} army
 */
export function renderScenarioSetupScreen(army) {
  renderScreen(() => {
    const opts = getScenarioOptions();

    getApp().innerHTML = `
      ${screenFrame({
        header: renderSetupHeader(army, "scenario"),
        main: `
          ${screenTitle("Scenario Setup", "Select any secondary objectives and rules options for this game.")}
          ${CONDITIONS.map((c) => renderCard(c, opts)).join("")}
          <fieldset>
            <legend class="mt-6 mb-3 text-lg font-bold text-wh-text">Winds of Magic</legend>
            ${WINDS.map((w) => windsCard(w, opts.winds)).join("")}
          </fieldset>
        `,
        mainClass: "flex-1 p-4 max-w-4xl mx-auto w-full",
        footer: navFooter(),
      })}
    `;

    // Track current count in memory so count buttons work without re-rendering
    let currentCount = opts.strategicLocations.count;

    bindCountPicker((count) => {
      currentCount = count;
    });

    // Strategic locations toggle shows/hides count picker
    document
      .getElementById("toggle-strategicLocations")
      ?.addEventListener("change", (e) => {
        const picker = document.getElementById("count-picker");
        const toggle = /** @type {HTMLInputElement} */ (e.target);
        if (picker) picker.classList.toggle("hidden", !toggle.checked);
      });

    byId("prev-btn").addEventListener("click", () => {
      navigate("/unit-assignment");
    });

    byId("next-btn").addEventListener("click", () => {
      saveScenarioOptions(chosenOptions(currentCount));
      navigate(
        hasWindsSetup(army, currentGame()) ? "/winds-of-magic" : "/deployment",
      );
    });

    bindSetupHeaderEvents();
  });
}
