import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {contentHash} from '../scripts/shipped-files.mjs';
import {syncManagedTree} from '../scripts/managed-skills.mjs';
test('managed files are created when missing and reported on every difference',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'managed-tree-'));
 try{
 const created=syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v1')}});
 assert.deepEqual(created.added,['references/rules.txt']);
 assert.equal(fs.readFileSync(path.join(dir,'references/rules.txt'),'utf8'),'v1');
 fs.writeFileSync(path.join(dir,'references/rules.txt'),'v1');
 const replaced=syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v2')},priorHashesForRelative:()=>new Set([contentHash(Buffer.from('v1'))])});
 assert.deepEqual(replaced.overwritten,['references/rules.txt']);
 assert.equal(fs.readFileSync(path.join(dir,'references/rules.txt'),'utf8'),'v2');
 fs.writeFileSync(path.join(dir,'references/rules.txt'),'local edits');
 const first=syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v2')}});
 const second=syncManagedTree({destination:dir,files:{'references/rules.txt':Buffer.from('v2')}});
 assert.deepEqual(first.conflicts,['references/rules.txt']);
 assert.deepEqual(second.conflicts,['references/rules.txt']);
 assert.equal(fs.readFileSync(path.join(dir,'references/rules.txt'),'utf8'),'local edits');
 assert.throws(()=>syncManagedTree({destination:dir,files:{'../escape':Buffer.from('bad')},conflicts:[]}),/Invalid managed path/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
