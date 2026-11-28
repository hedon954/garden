import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {syncManagedTree} from '../scripts/managed-skills.mjs';
test('recursive managed updates keep local edits and replace untouched files',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'managed-tree-'));
 try{
 const conflicts=[];
 let previous=syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v1'),'scripts/check.txt':Buffer.from('cli')},conflicts});
 fs.writeFileSync(path.join(dir,'references/rules.txt'),'local edits');
 previous=syncManagedTree({destination:dir,previous,files:{'references/rules.txt':Buffer.from('v2')},conflicts});
 assert.deepEqual(conflicts,['references/rules.txt']);
 assert.equal(fs.readFileSync(path.join(dir,'references/rules.txt'),'utf8'),'local edits');
 assert.equal(fs.existsSync(path.join(dir,'scripts/check.txt')),false);
 const again=[];
 syncManagedTree({destination:dir,previous,files:{'references/rules.txt':Buffer.from('v2')},conflicts:again});
 assert.deepEqual(again,[]);
 assert.throws(()=>syncManagedTree({destination:dir,files:{'../escape':Buffer.from('bad')},conflicts:[]}),/Invalid managed path/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
