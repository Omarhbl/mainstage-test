import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { webcrypto } from 'node:crypto';
const code=ts.transpileModule(fs.readFileSync('src/proxy.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function setup({role='editor',user=true,error=false,throws=false,configured=true,cookies=true,refresh=false}={}){
 const exports={}, calls=[];
 const response=(kind,headers={})=>({kind,headers:new Headers(headers),cookies:{set(...args){calls.push(['set-response',...args]);}}});
 const request={headers:new Headers(),nextUrl:{pathname:'/backoffice/articles'},url:'https://example.test/backoffice/articles',cookies:{getAll:()=>cookies?[{name:'sb-mainstage-team-auth.0',value:'test'}]:[],set(...args){calls.push(['set-request',...args]);}}};
 vm.runInNewContext(code,{exports,URL,Buffer,crypto:webcrypto,process:{env:configured?{NEXT_PUBLIC_SUPABASE_URL:'https://example.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'anon'}:{}},require:name=>name==='next/server'?{NextResponse:{next(){calls.push(['next']);return response('next');},redirect(url,status){return Object.assign(response('redirect',{location:String(url)}),{status});}}}:{createServerClient(_u,_k,options){calls.push(['create']);return {auth:{async getUser(){if(throws)throw Error('offline');if(refresh)options.cookies.setAll([{name:'sb-mainstage-team-auth',value:'fresh',options:{path:'/'}}]);return {data:{user:user?{id:'user'}:null},error};}},from(){calls.push(['profile']);return{select(){return this;},eq(){return this;},async maybeSingle(){return{data:{role},error:null};}};}};}}});
 return {run:()=>exports.proxy(request),calls};
}
test('missing cookies/configuration cannot reach auth or page rendering',async()=>{for(const options of [{cookies:false},{configured:false}]){const s=setup(options),r=await s.run();assert.equal(r.status,307);assert.equal(r.headers.get('location'),'https://example.test/login');assert.equal(s.calls.length,0);}});
test('invalid sessions, reader roles and auth errors are denied',async()=>{for(const options of [{user:false},{error:true},{throws:true},{role:'reader'},{role:'client'},{role:null}]){const r=await setup(options).run();assert.equal(r.status,307);assert.equal(r.headers.get('cache-control'),'private, no-store');}});
test('only admin and editor roles proceed',async()=>{for(const role of ['admin','editor']){const r=await setup({role}).run();assert.equal(r.kind,'next');assert.equal(r.headers.get('cache-control'),'private, no-store');}});
test('refreshed sessions reach downstream request and outgoing cookies',async()=>{const s=setup({refresh:true});assert.equal((await s.run()).kind,'next');const names=s.calls.map(c=>c[0]);assert.ok(names.indexOf('set-request')<names.lastIndexOf('next'));assert.ok(names.includes('set-response'));});
