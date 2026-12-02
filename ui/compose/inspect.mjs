import {parseCompose} from './markup.mjs';
import {looksLikePlayCompose} from './dil.mjs';
import {mapNativeScenes} from './scenes.mjs';
import {stripComposeIslands} from '../garden/svg-content.mjs';
/** Normalized static/native nodes. Dynamic component IR is validated separately. */
export function inspectComposeBody(body){
 const docs=[];
 if(looksLikePlayCompose(body))mapNativeScenes(stripComposeIslands(body),source=>{const p=parseCompose(source);if(p.ok)docs.push(p.doc);return source;});
 else {const p=parseCompose(body);if(p.ok)docs.push(p.doc);}
 const nodes=[];const walk=items=>items?.forEach(node=>{nodes.push(node);walk(node.children)});docs.forEach(doc=>walk(doc.nodes));
 return nodes;
}
