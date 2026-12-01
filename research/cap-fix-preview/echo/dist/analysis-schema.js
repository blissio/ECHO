export const sections = ['observations','hypotheses','alternatives','missingEvidence','nextSteps'];
export const responseSchema = {type:'object',properties:Object.fromEntries(sections.map(key=>[key,{type:'array',maxItems:3,items:{type:'object',properties:{text:{type:'string'},evidenceIds:{type:'array',items:{type:'string'}}},required:['text','evidenceIds'],additionalProperties:false}}])),required:sections,additionalProperties:false};
export function validateAnalysis(value, allowedIds) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Model did not return a structured analysis.');
  const clean={};let count=0;
  for(const section of sections){if(!Array.isArray(value[section])||value[section].length>3)throw Error('Model returned an invalid analysis section.');clean[section]=value[section].map(item=>{if(typeof item?.text!=='string'||!item.text.trim()||item.text.length>2000||!Array.isArray(item.evidenceIds)||!item.evidenceIds.length||item.evidenceIds.length>12||item.evidenceIds.some(id=>!allowedIds.has(id)))throw Error('Model returned a missing or unsupported evidence citation. No analysis was accepted.');count++;return {text:item.text,evidenceIds:[...new Set(item.evidenceIds)]};});}
  if(!count)throw Error('Model returned no evidence-linked analysis.');return clean;
}
