import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { conflictLine, mergePrompt } from './shipped-files.mjs';
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function inventory(root, prefix = '') {
  if (!fs.existsSync(root)) return {};
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error(`Managed kit cannot be a symlink: ${root}`);
  return Object.fromEntries(fs.readdirSync(path.join(root,prefix),{withFileTypes:true}).flatMap(entry=>{
    const relative=path.join(prefix,entry.name),full=path.join(root,relative);
    if(entry.isSymbolicLink()) throw new Error(`Managed kit cannot contain symlinks: ${full}`);
    return entry.isDirectory()?Object.entries(inventory(root,relative)):[[relative,fs.readFileSync(full)]];
  }));
}
/** Generic managed tree sync. Untouched files take the new copy. User edits stay, and are reported instead of replaced. */
export function syncManagedTree({ destination, files, previous = {}, conflicts = [] }) {
  const current=inventory(destination),next={};
  for(const relative of [...Object.keys(files),...Object.keys(previous)])if(path.isAbsolute(relative)||relative.split(/[\\/]/u).includes('..'))throw new Error('Invalid managed path');
  for(const [relative,bytes] of Object.entries(files)) {
    if(path.isAbsolute(relative)||relative.split(/[\\/]/u).includes('..'))throw new Error('Invalid managed path');
    const target=path.join(destination,relative),old=current[relative];
    const latest=hash(bytes);
    if(!old){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);next[relative]=latest;continue;}
    if(old.equals(bytes)||hash(old)===previous[relative]){
      if(!old.equals(bytes))fs.writeFileSync(target,bytes);
      next[relative]=latest;continue;
    }
    if(previous[relative]&&hash(bytes)===previous[relative]){next[relative]=previous[relative];continue;}
    conflicts.push(relative);
    next[relative]=latest;
  }
  for(const relative of Object.keys(previous)) if(!Object.hasOwn(files,relative)&&current[relative]) {
    if(hash(current[relative])!==previous[relative]){conflicts.push(relative);continue;}
    fs.unlinkSync(path.join(destination,relative));
  }
  return next;
}
/** Read-only language overlay: English entry point inherits shared references/scripts. */
export function managedSkillBundle({ engineRoot, name, lang = 'zh' }) {
  const files=inventory(path.join(engineRoot,'.agents/skills',name));
  if(!files['SKILL.md'])throw new Error(`Missing ${name}/SKILL.md; no skills changed.`);
  if(lang==='en')Object.assign(files,inventory(path.join(engineRoot,'templates/skills-en',name)));
  return files;
}
export function installManagedSkills({ engineRoot, siteRoot, lang = 'zh', log = console.log }) {
  const source=path.join(engineRoot,'.agents/skills');
  // Do not retire anything until the complete replacement entry point exists.
  if(!fs.existsSync(path.join(source,'garden-compose/SKILL.md')))throw new Error('Replacement garden-compose kit is missing; no skills changed.');
  const names=['garden-compose','garden-post-review'];
  const bundles=Object.fromEntries(names.map(name=>[name,managedSkillBundle({engineRoot,name,lang})]));
  const statePath=path.join(siteRoot,'.garden/managed-skills.json');
  let state={};try{state=JSON.parse(fs.readFileSync(statePath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
  const targetRoot=path.join(siteRoot,'.agents/skills');
  for(const name of names)inventory(path.join(targetRoot,name));
  const next={};
  for(const name of names){
    const conflicts=[];
    next[name]=syncManagedTree({destination:path.join(targetRoot,name),files:bundles[name],previous:state[name]??{},conflicts});
    const engineDir=path.join(engineRoot,'.agents/skills',name);
    for(const relative of conflicts){
      const localPath=path.join(targetRoot,name,relative);
      log(conflictLine({name:path.join('.agents/skills',name,relative),lang,prompt:mergePrompt({name:path.join('.agents/skills',name,relative),localPath,gardenPath:path.join(engineDir,relative),lang})}));
    }
  }
  fs.mkdirSync(path.dirname(statePath),{recursive:true});const tmp=statePath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(next,null,2)+'\n');fs.renameSync(tmp,statePath);
  return names;
}
