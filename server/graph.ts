import {Annotation,StateGraph,START,END,MemorySaver,Command,interrupt} from '@langchain/langgraph';
import {PostgresSaver} from '@langchain/langgraph-checkpoint-postgres';
import {z} from 'zod';
import {type Case,missing} from './domain';
import {Suggestion,resolveProvider,requestSuggestion} from './provider';
import {createHash} from 'node:crypto';
const State=Annotation.Root({case:Annotation<Case>(),lang:Annotation<'hi'|'en'>(),checks:Annotation<string[]>(),suggestion:Annotation<z.infer<typeof Suggestion>>(),mode:Annotation<string>(),provider:Annotation<string>(),model:Annotation<string>(),review:Annotation<string>()});
const labels={death:['मृत्यु प्रमाण','Death certificate'],relationship:['रिश्ते का प्रमाण','Relationship proof'],record:['खतौनी','Land record'],fieldReport:['स्थल रिपोर्ट','Field report'],notice:['सूचना व आपत्तियों की जाँच','Notice and objection review']};
const builder=new StateGraph(State).addNode('check',s=>({checks:missing(s.case).map(k=>labels[k][s.lang==='hi'?0:1])})).addNode('assist',async s=>{
 const hi=s.lang==='hi';const stage=s.case.stage; const fallback={summary:hi?'नियम-आधारित जाँच: '+(s.checks.length?s.checks.join(', ')+' अनुपलब्ध हैं।':'सभी आवश्यक प्रमाण चिह्नित हैं।')+' अधिकारी स्वयं प्रमाण देखें।':'Rule-based check: '+(s.checks.length?s.checks.join(', ')+' missing.':'All checklist items marked present.')+' Officer must verify the underlying evidence.',next:hi?[stage==='intake'?'आवेदन और प्रमाण मिलाएँ।':stage==='field'?'स्थल रिपोर्ट दर्ज करें।':'रिकॉर्ड, आपत्ति और अधिकारी की टिप्पणी जाँचें।','अंतिम निर्णय अधिकारी का है।']:[stage==='intake'?'Compare application and evidence.':stage==='field'?'Record field findings.':'Examine records, objections and officer findings.','The officer makes the decision.']};
 const config=resolveProvider();
 if(config.provider==='mock')return {suggestion:fallback,mode:'mock-rule-based',provider:config.provider,model:config.model};
 try{const result=await requestSuggestion(config,{stage,missing:s.checks,lang:s.lang});return {suggestion:result,mode:'llm',provider:config.provider,model:config.model};}
 catch{return {suggestion:fallback,mode:'fallback-rule-based',provider:config.provider,model:config.model};}
}).addNode('humanReview',s=>({review:z.enum(['acknowledge','dismiss']).parse(interrupt({suggestion:s.suggestion,mode:s.mode}))})).addEdge(START,'check').addEdge('check','assist').addEdge('assist','humanReview').addEdge('humanReview',END);
const memory=builder.compile({checkpointer:new MemorySaver()});let persisted:ReturnType<typeof builder.compile>|undefined;let saver:PostgresSaver|undefined;export async function setupGraph(url:string){saver=PostgresSaver.fromConnString(url);await saver.setup();persisted=builder.compile({checkpointer:saver});}export async function closeGraph(){await saver?.end();saver=undefined;persisted=undefined;}
const config=(c:Case,lang:'hi'|'en')=>{const p=resolveProvider();const fingerprint=createHash('sha256').update(p.provider+'|'+p.model+'|'+p.endpoint+'|'+p.maxOutputTokens).digest('hex').slice(0,12);return {configurable:{thread_id:c.id+':'+c.version+':'+c.stage+':'+lang+':'+fingerprint},durability:'sync' as const}};
export async function assist(c:Case,lang:'hi'|'en'){const g=persisted||memory;const cfg=config(c,lang);const existing=await g.getState(cfg);const r=existing.values?.suggestion?existing.values:await g.invoke({case:c,lang},cfg);return {checks:r.checks,suggestion:r.suggestion,mode:r.mode,provider:r.provider,model:r.model,review:r.review||null};}

export async function review(c:Case,lang:'hi'|'en',choice:'acknowledge'|'dismiss'){const g=persisted||memory;const cfg=config(c,lang);const prev=await g.getState(cfg);if(!prev.values?.suggestion)throw Error('No pending AI suggestion');if(prev.values.review===choice)return {review:choice};if(prev.values.review)throw Error('Suggestion already reviewed differently');const r=await g.invoke(new Command({resume:choice}),cfg);return {review:r.review};}
