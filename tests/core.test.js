import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCard,cameraError} from '../public/core.js';
test('valid official card URLs, canonicalized',()=>{
  assert.equal(validateCard(' https://game.sounder.se/v/ftfoy/ '),'https://game.sounder.se/v/ftfoy');
  assert.equal(validateCard('https://game.sounder.se/v/A0F07?utm_source=x#y'),'https://game.sounder.se/v/A0F07');
});
test('rejects wrong host, scheme, port, path, credentials and nonsense',()=>{
  for(const x of ['http://game.sounder.se/v/ftfoy','https://game.sounder.se.evil/v/ftfoy','https://game.sounder.se:4430/v/ftfoy','https://foo@game.sounder.se/v/ftfoy','https://game.sounder.se/v/ftfoy/extra','https://game.sounder.se/v/ab','javascript:alert(1)','x','https://game.sounder.se/v/%61bcde'])
    assert.equal(validateCard(x),null,x);
});
test('camera messages offer an alternative',()=>{
  assert.match(cameraError({name:'NotAllowedError'}),/bild/);
  assert.match(cameraError({name:'NotFoundError'}),/länk/);
  assert.match(cameraError({name:'NotReadableError'}),/upptagen/);
});
