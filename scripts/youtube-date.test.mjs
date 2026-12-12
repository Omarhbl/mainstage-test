import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/youtube.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:()=>({FALLBACK_YOUTUBE_FEED:{videos:[]}}),Date,Intl});
test('YouTube dates follow Casablanca midnight across browser timezones',()=>{for(const tz of ['UTC','America/Los_Angeles','Asia/Seoul']){process.env.TZ=tz;assert.equal(exports.formatYouTubeDate('2026-04-10T00:30:00Z'),'10/04/2026');}assert.equal(exports.formatYouTubeDate('bad'),'bad');assert.equal(exports.formatYouTubeDate(), '');});
