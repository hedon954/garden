import fs from 'node:fs';
import path from 'node:path';
function inventory(root, prefix = '') {
  if (!fs.existsSync(root)) return {};
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error(`Managed kit cannot be a symlink: ${root}`);
  return Object.fromEntries(fs.readdirSync(path.join(root,prefix),{withFileTypes:true}).flatMap(entry=>{
    const relative=path.join(prefix,entry.name),full=path.join(root,relative);
    if(entry.isSymbolicLink()) throw new Error(`Managed kit cannot contain symlinks: ${full}`);
    return entry.isDirectory()?Object.entries(inventory(root,relative)):[[relative,fs.readFileSync(full)]];
  }));
}
/** Generic managed tree sync. Missing files are created. A different file stays and is reported every time. */
export function syncManagedTree({ destination, files }) {
  const current=inventory(destination),added=[],conflicts=[];
  for(const [relative,bytes] of Object.entries(files)) {
    if(path.isAbsolute(relative)||relative.split(/[\\/]/u).includes('..'))throw new Error('Invalid managed path');
    const target=path.join(destination,relative),old=current[relative];
    if(!old){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);added.push(relative);continue;}
    if(old.equals(bytes))continue;
    conflicts.push(relative);
  }
  return {added,conflicts};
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
  const targetRoot=path.join(siteRoot,'.agents/skills');
  const added=[],conflicts=[];
  for(const name of names)inventory(path.join(targetRoot,name));
  for(const name of names){
    const result=syncManagedTree({destination:path.join(targetRoot,name),files:bundles[name]});
    const engineDir=path.join(engineRoot,'.agents/skills',name);
    for(const relative of result.added)added.push({name:path.join('.agents/skills',name,relative),localPath:path.join(targetRoot,name,relative)});
    for(const relative of result.conflicts)conflicts.push({name:path.join('.agents/skills',name,relative),localPath:path.join(targetRoot,name,relative),gardenPath:path.join(engineDir,relative)});
  }
  return {names,added,conflicts};
}
