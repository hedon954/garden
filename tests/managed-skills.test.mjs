import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {syncManagedTree} from '../scripts/managed-skills.mjs';
test('managed files are created when missing and reported on every difference',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'managed-tree-'));
 try{
 const conflicts=[];
 syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v1')},conflicts});
 assert.equal(fs.readFileSync(path.join(dir,'references/rules.txt'),'utf8'),'v1');
 fs.writeFileSync(path.join(dir,'references/rules.txt'),'local edits');
 syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v2')},conflicts});
 syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v2')},conflicts});
 assert.deepEqual(conflicts,['references/rules.txt','references/rules.txt']);
 assert.equal(fs.readFileSync(path.join(dir,'references/rules.txt'),'utf8'),'local edits');
 assert.throws(()=>syncManagedTree({destination:dir,files:{'../escape':Buffer.from('bad')},conflicts:[]}),/Invalid managed path/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
