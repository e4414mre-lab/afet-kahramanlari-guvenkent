import assert from "node:assert/strict";
import test from "node:test";
import { objectiveFor } from "../src/game/objective.ts";
import { HALL_HOTSPOTS } from "../src/game/townHallData.ts";
import { LOCATIONS } from "../src/game/cityModel.ts";
import type { StoryQuest } from "../src/game/story.ts";

const QUESTS: StoryQuest[] = [
  "notStarted",
  "speakToMayor",
  "inspectCertificate",
  "reviewCityPlan",
  "goToSchool",
];

test("every chapter 1 step points at a real place in the square and the town hall", () => {
  const square = new Set<string>(LOCATIONS.map((l) => l.id));
  const hall = new Set<string>(HALL_HOTSPOTS.map((h) => h.id));
  for (const quest of QUESTS) {
    assert.ok(
      square.has(objectiveFor("CitySquare", quest, false) ?? ""),
      `square ${quest}`,
    );
    assert.ok(
      hall.has(objectiveFor("TownHall", quest, false) ?? ""),
      `hall ${quest}`,
    );
  }
});

test("the marker follows the story order", () => {
  assert.equal(objectiveFor("CitySquare", "notStarted", false), "townHall");
  assert.equal(objectiveFor("TownHall", "speakToMayor", false), "mayor");
  assert.equal(
    objectiveFor("TownHall", "inspectCertificate", false),
    "certificate",
  );
  assert.equal(objectiveFor("TownHall", "reviewCityPlan", false), "plan");
  assert.equal(objectiveFor("TownHall", "goToSchool", false), "exit");
  assert.equal(objectiveFor("CitySquare", "goToSchool", false), "school");
});

test("after chapter 1 and in other scenes no marker is shown", () => {
  assert.equal(objectiveFor("CitySquare", "goToSchool", true), undefined);
  assert.equal(objectiveFor("TownHall", "goToSchool", true), undefined);
  assert.equal(objectiveFor("SchoolClassroom", "goToSchool", false), undefined);
});
