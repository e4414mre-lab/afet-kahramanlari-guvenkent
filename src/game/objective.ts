import type { InteractionId, SceneId, StoryQuest } from "./story.ts";

/**
 * Where Çağrı should go next in chapter 1, per scene and quest step. The marker is drawn on
 * that hotspot's standing spot. Scenes not listed here keep their own guidance.
 */
const OBJECTIVES: Partial<
  Record<SceneId, Partial<Record<StoryQuest, InteractionId>>>
> = {
  CitySquare: {
    notStarted: "townHall",
    speakToMayor: "townHall",
    inspectCertificate: "townHall",
    reviewCityPlan: "townHall",
    goToSchool: "school",
  },
  TownHall: {
    notStarted: "mayor",
    speakToMayor: "mayor",
    inspectCertificate: "certificate",
    reviewCityPlan: "plan",
    goToSchool: "exit",
  },
};

/** Chapter 1 ends at the school door; later visits to the square or town hall show no marker. */
export function objectiveFor(
  scene: SceneId,
  quest: StoryQuest,
  schoolVisited: boolean,
): InteractionId | undefined {
  return schoolVisited ? undefined : OBJECTIVES[scene]?.[quest];
}
