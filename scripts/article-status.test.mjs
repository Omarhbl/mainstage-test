import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { webcrypto } from 'node:crypto';
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
test('article preflight returns real 404, 503 on lookup failure, and allows published slugs',async()=>{
  for(const result of [false,true,'error']){
    const exports={};class NextResponse extends Response{static next(){return new NextResponse(null,{status:200});}}
    vm.runInNewContext(compile('src/proxy.ts'),{exports,Buffer,crypto:webcrypto,URL,process:{env:{}},require:n=>n==='next/server'?{NextResponse}:n==='@/lib/article-exists'?{publishedArticleExists:async()=>{if(result==='error')throw Error('secret diagnostic');return result;}}:{}});
    const response=await exports.proxy({url:'https://example.test/articles/test',nextUrl:{pathname:'/articles/test'},headers:new Headers()});
    assert.equal(response.status,result==='error'?503:result?200:404);
    assert.doesNotMatch(await response.text(),/secret diagnostic|articleTitle/);
  }
});
test('article preflight selects only a matching published slug',async()=>{
  const calls=[];const query={select:v=>{calls.push(['select',v]);return query;},eq:(k,v)=>{calls.push([k,v]);return query;},maybeSingle:async()=>({data:{slug:'story'},error:null})};const exports={};
  vm.runInNewContext(compile('src/lib/article-exists.ts'),{exports,require:n=>n==='@/lib/supabase/server'?{createSupabaseAdminClient:()=>({from:()=>query})}:n==='@/lib/articles'?{articlesBySlug:{}}:{}});
  assert.equal(await exports.publishedArticleExists('story'),true);
  assert.deepEqual(calls,[['select','slug'],['slug','story'],['status','published']]);
});
