import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
let row={data:JSON.stringify({name:'Gala',tasks:[{id:'one'}],volunteers:[{name:'Private'}]}),revision:46};
let writes=0;
globalThis.testDB = {
 prepare(sql) {
  return { bind(...values) {
   return {
    async first() { return row; },
    async run() {
     writes++;
     if(sql.startsWith('INSERT') || values[2]!==row.revision) return {meta:{changes:0}};
     row={data:values[0],revision:row.revision+1};
     return {meta:{changes:1}};
    }
   };
  }};
 }
};
const source=readFileSync(new URL('../app/api/state/route.ts',import.meta.url),'utf8').replace("import { env } from 'cloudflare:workers';",'const env={DB:globalThis.testDB};');
const {GET,PUT}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
function req(email,revision=46,origin='https://gala.test'){return new Request('https://gala.test/api/state',{method:'PUT',headers:{...(email?{'oai-authenticated-user-id':'test-user','oai-authenticated-user-email':email}:{}),origin,'content-type':'application/json'},body:JSON.stringify({data:{name:'Gala',tasks:[{id:'two'}],volunteers:[]},revision})})}
let publicData=await (await GET(new Request('https://gala.test/api/state'))).json();assert.equal(publicData.canEdit,false);assert.equal(publicData.data.tasks.length,1);assert.deepEqual(publicData.data.volunteers,[]);
assert.equal((await PUT(req(null))).status,401);assert.equal((await PUT(req('stranger@example.com'))).status,403);assert.equal((await PUT(req('kemie.stv@gmail.com',46,'https://evil.test'))).status,403);assert.equal(writes,0);
for(const email of ['justine.stv@gmail.com','kemie.stv@gmail.com']){const access=await(await GET(req(email))).json();assert.equal(access.canEdit,true);assert.equal((await PUT(req(email,row.revision))).status,200)}
assert.equal((await PUT(req('justine.stv@gmail.com',46))).status,409);assert.equal((await PUT(req('kemie.stv@gmail.com',0))).status,409);assert.equal(row.revision,48);
console.log('PASS: public reading; two editors; unauthorized and cross-origin writes blocked; stale edits rejected.');
const doc={id:'doc-1',title:'Programme',url:'https://example.com/programme.pdf',category:'Organisation',notes:''};
function docRequest(documents,revision=row.revision){return new Request('https://gala.test/api/state',{method:'PUT',headers:{'oai-authenticated-user-id':'test-user','oai-authenticated-user-email':'kemie.stv@gmail.com',origin:'https://gala.test','content-type':'application/json'},body:JSON.stringify({data:{name:'Gala',tasks:[],volunteers:[],documents},revision})})}
assert.equal((await PUT(docRequest([{...doc,url:'javascript:alert(1)'}]))).status,400);
assert.equal((await PUT(docRequest([doc]))).status,200);
assert.deepEqual(JSON.parse(row.data).documents,[doc]);
assert.equal((await PUT(req('justine.stv@gmail.com',row.revision))).status,200);
assert.deepEqual(JSON.parse(row.data).documents,[doc]);
assert.deepEqual((await(await GET(new Request('https://gala.test/api/state'))).json()).data.documents,[doc]);
assert.equal((await PUT(docRequest([]))).status,200);
assert.deepEqual(JSON.parse(row.data).documents,[]);
console.log('PASS: document create/read/delete, unsafe links blocked, old clients preserve documents');
const lead={Bar:'Marie D.',Mambos:'Karim B.'};
function leadRequest(extra,revision=row.revision){return new Request('https://gala.test/api/state',{method:'PUT',headers:{'oai-authenticated-user-id':'test-user','oai-authenticated-user-email':'kemie.stv@gmail.com',origin:'https://gala.test','content-type':'application/json'},body:JSON.stringify({data:{name:'Gala',tasks:[],documents:[],volunteers:[{id:'v1',name:'Léa',role:'',start:'',end:'',notes:'',pole:'Bar'}],...extra},revision})})}
assert.equal((await PUT(leadRequest({poleLeads:['Marie']}))).status,400);
assert.equal((await PUT(leadRequest({poleLeads:{Bar:42}}))).status,400);
assert.equal((await PUT(leadRequest({poleLeads:lead}))).status,200);
assert.deepEqual(JSON.parse(row.data).poleLeads,lead);
assert.equal((await PUT(req('justine.stv@gmail.com',row.revision))).status,200);
assert.deepEqual(JSON.parse(row.data).poleLeads,lead);
const hidden=(await(await GET(new Request('https://gala.test/api/state'))).json()).data;
assert.equal(hidden.poleLeads,undefined);assert.deepEqual(hidden.volunteers,[]);
assert.deepEqual((await(await GET(req('kemie.stv@gmail.com'))).json()).data.poleLeads,lead);
console.log('PASS: pole leads validated, kept for old clients and hidden from the public');
function volunteerRequest(v){return leadRequest({poleLeads:lead,volunteers:[{id:'v2',name:'Tom',role:'',start:'',end:'',notes:'',pole:'Mambos',...v}]})}
assert.equal((await PUT(volunteerRequest({phone:'06 12 34 56 78',email:'tom@example.com',consent:true}))).status,200);
assert.equal((await PUT(volunteerRequest({phone:'<script>'}))).status,400);
assert.equal((await PUT(volunteerRequest({email:'pas-un-mail'}))).status,400);
assert.equal((await PUT(volunteerRequest({consent:'oui'}))).status,400);
assert.equal((await PUT(volunteerRequest({phone:'',email:'',consent:false}))).status,200);
assert.deepEqual((await(await GET(new Request('https://gala.test/api/state'))).json()).data.volunteers,[]);
console.log('PASS: volunteer contacts validated and never shown to the public');
