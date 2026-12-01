import test from 'node:test';
import assert from 'node:assert/strict';
import {brand} from '../src/brand.mjs';

const copyButton='onClick:()=>{navigator.clipboard.writeText(o.addresses.token),r(!0),setTimeout(()=>r(!1),1500)},children:n?"Copied":"Copy CA"';
const address='0x1234567890abcdef1234567890abcdef12345678';

test('configured contract address is shown briefly and copied in full',()=>{
 const output=brand(copyButton,'chunk.js',address);
 assert.ok(output.includes(`navigator.clipboard.writeText("${address}")`));
 assert.ok(output.includes('children:n?"Copied":"CA: 0x1234…5678"'));
 assert.ok(!output.includes('Copy CA'));
});

test('missing contract address keeps the copy action disabled',()=>{
 const output=brand(copyButton,'chunk.js');
 assert.ok(output.includes('disabled:!0,children:"CA: coming soon"'));
});
