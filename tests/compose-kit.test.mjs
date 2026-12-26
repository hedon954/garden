import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {managedSkillBundle,installManagedSkills} from '../scripts/managed-skills.mjs';
const engineRoot=new URL('../',import.meta.url).pathname;
const kit=path.join(engineRoot,'.agents/skills/garden-compose');
function run(script,args,cwd){return spawnSync(process.execPath,[path.join(kit,'scripts',script+'.mjs'),...args],{cwd,env:{...process.env,GARDEN_SITE:cwd,GARDEN_UI_NO_COPY:'1'},encoding:'utf8'});}
test('English entry point overlays shared kit recursively without writing any skills',()=>{
 const en=managedSkillBundle({engineRoot,name:'garden-compose',lang:'en'}),zh=managedSkillBundle({engineRoot,name:'garden-compose'});
 assert.deepEqual(en['SKILL.md'],fs.readFileSync(path.join(engineRoot,'templates/skills-en/garden-compose/SKILL.md')));
 assert.match(en['SKILL.md'].toString(),/Use one garden compose fence\./);
 for(const name of ['scripts/check.mjs','scripts/apply.mjs','references/static-play.md','references/colors.md','references/examples.md','references/layout-recipes.md','references/visual-selection.md','references/composition-patterns.md','references/rendering-model.md'])assert.deepEqual(en[name],zh[name]);
});
test('shipped examples and wrappers pass authoritative CLI checks in an isolated site',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'compose-kit-'));
 try{
  fs.mkdirSync(path.join(root,'node_modules/.bin'),{recursive:true});
  fs.symlinkSync(path.join(engineRoot,'bin/garden.mjs'),path.join(root,'node_modules/.bin/garden'));
  fs.writeFileSync(path.join(root,'package.json'),'{"private":true}');
  const examples=fs.readFileSync(path.join(kit,'references/examples.md'),'utf8');
  const fences=[...examples.matchAll(/^```garden compose[^\n]*\n[\s\S]*?^```/gm)].map(m=>m[0]);
  assert.equal(fences.length,4);
  const recipe=fs.readFileSync(path.join(kit,'references/layout-recipes.md'),'utf8');
  const cards=[...recipe.matchAll(/^```garden compose[^\n]*\n[\s\S]*?^```/gm)].map(m=>m[0]);
  assert.ok(cards.length>=2,'card and editorial recipes must be present');fences.push(...cards);
  const patterns=fs.readFileSync(path.join(kit,'references/composition-patterns.md'),'utf8');
  fences.push(...[...patterns.matchAll(/^```garden compose[^\n]*\n[\s\S]*?^```/gm)].map(m=>m[0]));
  fs.writeFileSync(path.join(root,'post.md'),fences.join('\n\n')+'\n');
  const checked=run('check',['post.md'],root);assert.equal(checked.status,0,checked.stderr);
  const scan=run('scan',['post.md'],root);assert.equal(scan.status,0,scan.stderr);assert.doesNotThrow(()=>JSON.parse(scan.stdout));
  const prompt=run('prompt',[],root);assert.equal(prompt.status,0,prompt.stderr);assert.match(prompt.stdout,/backgroundColor/);assert.doesNotMatch(prompt.stdout,/不要写(?:脚本、)?色值/);
  fs.writeFileSync(path.join(root,'post.md'),'```garden compose\n两个卡片\n```\n');
  const failed=run('check',['post.md'],root);assert.equal(failed.status,1,failed.stderr);assert.match(failed.stderr,/garden-compose skill/);assert.equal(fs.existsSync(path.join(root,'.garden/ui-fix-prompt.md')),false);
  fs.writeFileSync(path.join(root,'replacement.md'),fences[0]);
  const applied=run('apply',['post.md','--at','1','--file','replacement.md'],root);assert.equal(applied.status,0,applied.stderr);
  assert.equal(run('check',['post.md'],root).status,0);
  // Play replacement is validated using the same path as scan/check.
  fs.writeFileSync(path.join(root,'replacement.md'),fences[1]);
  assert.equal(run('apply',['post.md','--at','1','--file','replacement.md'],root).status,0);
  assert.equal(run('check',['post.md'],root).status,0);
  const before=fs.readFileSync(path.join(root,'post.md'),'utf8');
  fs.writeFileSync(path.join(root,'replacement.md'),fences[1].replace('seats * 24','absent * 24'));
  assert.equal(run('apply',['post.md','--at','1','--file','replacement.md'],root).status,1);
  assert.equal(fs.readFileSync(path.join(root,'post.md'),'utf8'),before);

 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('both locales install every shared operational reference verbatim',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'compose-kit-locales-'));
 try{
  for(const lang of ['zh','en']){
   const siteRoot=path.join(root,lang);
   installManagedSkills({engineRoot,siteRoot,lang,log:()=>{}});
   const expected=managedSkillBundle({engineRoot,name:'garden-compose',lang});
   for(const [relative,bytes] of Object.entries(expected))assert.deepEqual(fs.readFileSync(path.join(siteRoot,'.agents/skills/garden-compose',relative)),bytes,lang+':'+relative);
   assert.match(expected['SKILL.md'].toString(),/rendering-model\.md/);
   assert.ok(expected['references/rendering-model.md']);
  }
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
