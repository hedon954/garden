import {scanFences} from "./parse.mjs";
import {parseCompose} from "../compose/index.mjs";
import {looksLikePlayCompose} from "../compose/dil.mjs";
import {mapNativeScenes} from "../compose/scenes.mjs";
import {stripComposeIslands} from "./svg-content.mjs";
export { registrableLabel, sourceHost, sourceIcon, sourceLetter } from "./source-icon-core.mjs";

/** Resource and citation URLs in actual Compose trees, including native Play scenes. */
export function gardenSourceUrls(markdown) {
  const urls = [];
  const walk = (value,key="") => {
    if(Array.isArray(value))value.forEach(item=>walk(item,key));
    else if(value&&typeof value==="object")Object.entries(value).forEach(([k,v])=>walk(v,k));
    else if((key==="url"||key==="source")&&typeof value==="string"&&/^https?:\/\//u.test(value))urls.push(value);
  };
  const visit = nodes => nodes?.forEach(node=>{if(node.type==="feature")walk(node.props);else visit(node.children);});
  for(const fence of scanFences(markdown)) {
    if(!/^garden compose(?:\s|$)/u.test(fence.info))continue;
    if(looksLikePlayCompose(fence.body))mapNativeScenes(stripComposeIslands(fence.body),source=>{const parsed=parseCompose(source);if(parsed.ok)visit(parsed.doc.nodes);return source;});
    else {const parsed=parseCompose(fence.body);if(parsed.ok)visit(parsed.doc.nodes);}
  }
  return [...new Set(urls)];
}
