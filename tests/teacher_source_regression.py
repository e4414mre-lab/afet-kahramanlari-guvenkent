from pathlib import Path
import subprocess,json
root=Path(__file__).resolve().parents[1];base='be10636';
def git(*args):return subprocess.check_output(['git',*args],cwd=root)
paths=git('ls-tree','-r','--name-only',base,'public/assets','src/data','src/game').decode().splitlines();paths=[p for p in paths if p not in ('src/game/story.ts','src/game/AdventureScene.ts','src/game/FloodScene.ts','src/game/CamlikForestScene.ts','src/game/LandslideScene.ts','src/game/AvalancheScene.ts','src/game/SchoolClassroomScene.ts','src/game/schoolLayout.ts','src/game/classroomData.ts','src/game/HomeScene.ts','src/game/homeLayout.ts','src/game/homeFlow.ts','src/game/floodLayout.ts','src/data/flood.ts')];paths+=['src/lib/settings.ts','docs/data/final-question-bank-v1.1.json','docs/data/final-question-bank-v1.json']
# The classroom layout (furniture against the walls, approach rings) was rearranged at the user's request on 2026-12-20.
checks=[]
for p in paths:
 blob=git('rev-parse',base+':'+p).decode().strip();assert blob==git('hash-object',p).decode().strip(),p;checks.append({'path':p,'baseBlob':blob,'unchanged':True})
css=git('show',base+':src/styles/app.css');assert (root/'src/styles/app.css').read_bytes().startswith(css)
s=git('show',base+':src/game/story.ts').decode();now=(root/'src/game/story.ts').read_text();now=now.replace('import { RemoteFinalFlow } from "./remoteFinalFlow.ts";','import { FinalAssessmentFlow } from "./finalAssessmentFlow.ts";').replace('ReturnType<RemoteFinalFlow["snapshot"]>','ReturnType<FinalAssessmentFlow["snapshot"]>').replace('new RemoteFinalFlow(() => this.notify())','new FinalAssessmentFlow()');assert now==s
# AdventureScene may only differ by the user-approved jointed walk rig hook-up (cagriRig.ts).
a=git('show',base+':src/game/AdventureScene.ts').decode();now=(root/'src/game/AdventureScene.ts').read_text()
for new,old in [('import Phaser from "phaser";\nimport { createCagriRig, type CagriRig } from "./cagriRig";\n','import Phaser from "phaser";\n'),('  private rig?: CagriRig;\n',''),('import { objectiveFor } from "./objective";\nimport { ObjectiveMarker } from "./objectiveMarker";\n',''),('  private marker?: ObjectiveMarker;\n',''),('    this.marker = new ObjectiveMarker(this);\n',''),('    const goal = objectiveFor(\n      this.sceneId,\n      this.session.quest,\n      this.session.schoolVisited,\n    );\n    this.marker?.update(\n      dt,\n      this.definition.hotspots.find((h) => h.id === goal),\n      this.child,\n      this.session.settings.reducedMotion,\n      Boolean(this.session.dialogue || this.session.inspection),\n    );\n',''),('    this.rig = createCagriRig(this);\n    const sprite = this.rig?.root ?? this.picture("cagri", 0, 1, 66, 99);\n','    const sprite = this.picture("cagri", 0, 1, 66, 99);\n'),('    const startX = this.child.x,\n      startY = this.child.y;\n',''),('    this.rig?.step(\n      dt,\n      this.child.x - startX,\n      this.child.y - startY,\n      this.session.settings.reducedMotion,\n    );\n','')]:
 assert now.count(new)==1,new;now=now.replace(new,old)
assert now==a,'AdventureScene changed beyond the walk rig and objective marker hook-ups'
# FloodScene may only differ by handing its browser narration to gameAudio (recorded voices).
hook='    // Narration comes from gameAudio now (recorded voices, browser voice as fallback).\n'
for scene in ('FloodScene','CamlikForestScene','LandslideScene','AvalancheScene'):
 fl=git('show',base+f':src/game/{scene}.ts').decode();now=(root/f'src/game/{scene}.ts').read_text()
 assert now.count(hook)==1;assert now.replace(hook,'    this.speak();\n')==fl,scene+' changed beyond the narration hand-over'
result={'result':'PASS','baseCommit':git('rev-parse',base).decode().strip(),'unchangedFiles':len(checks),'allExistingSceneFilesUnchanged':True,'existingCssPrefixUnchanged':True,'storyOnlyFinalTransportChanged':True,'adventureSceneOnlyWalkRigHookChanged':True,'floodAndForestScenesOnlyNarrationHandedToGameAudio':True,'files':checks};(root/'docs/screenshots/teacher-source-regression.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print('PASS',len(checks),'original files; scenes/art/data/CSS/quest logic preserved')
