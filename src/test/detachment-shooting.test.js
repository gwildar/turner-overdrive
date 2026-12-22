/**
 * A detachment's shooting weapon: a Skaven Weapon Team's Ratling Gun goes
 * on its host's card in the shooting phase, named for the team and shot
 * with the team's BS.
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { currentGame } from "../state.js";
import { shootingRows } from "../shooting/rules/shooting.js";
import list from "./fixtures/sk-renegade.owb.json";

const army = parseArmyList(structuredClone(list));
const stormvermin = army.units.find((u) => u.id.startsWith("stormvermin"));

describe("a detachment's shooting weapons", () => {
  it("the host carries its Weapon Team's Ratling Gun, named for the team", () => {
    const gun = stormvermin?.shootingWeapons.find((w) =>
      w.name.startsWith("Ratling Gun"),
    );
    expect(gun?.crewName).toMatch(/^Weapon Team/);
    expect(gun?.crewBS).toBe("3");
  });

  it("shows in the shooting phase, on the Stormvermin's card", () => {
    const { weaponRows } = shootingRows(army, currentGame());
    const row = weaponRows.find((r) => r.weapon?.name.startsWith("Ratling"));
    expect(row?.unitName).toBe(stormvermin?.name);
    expect(row?.crewName).toMatch(/^Weapon Team/);
  });

  it("a team with a combat weapon only adds no shooting", () => {
    const clanrats = army.units.find((u) => u.id.startsWith("clanrats"));
    expect(clanrats?.shootingWeapons.map((w) => w.name)).not.toContain(
      "Warp Grinder",
    );
  });
});
