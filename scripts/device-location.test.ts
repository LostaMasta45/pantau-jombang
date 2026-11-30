import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseDeviceFix, freshDeviceFix, readDeviceFix, locationDistance, LOCATION_REFRESH_MS} from '../lib/weather/device-location';
const now=1800000000000;
const fix={lat:-7.54612,lng:112.23314,accuracy:20,timestamp:now};
const position=(lat=fix.lat,lng=fix.lng,accuracy=fix.accuracy,timestamp=now)=>({coords:{latitude:lat,longitude:lng,accuracy,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp});
test('fresh approximate PC location is accepted and retains its actual accuracy',()=>{
  const coarse=readDeviceFix(position(-7.54,112.23,2400),now);
  assert(coarse);assert.equal(coarse.accuracy,2400);assert.equal(chooseDeviceFix(null,coarse,now),coarse);
});
test('precise GPS improves an initial coarse location',()=>{
  const coarse={...fix,lat:-7.54,accuracy:2400};
  assert.equal(chooseDeviceFix(coarse,{...fix,timestamp:now+1000},now+1000).accuracy,20);
});
test('coarse overlapping network fix does not displace a recent precise fix',()=>{
  const network={...fix,lat:fix.lat+.005,accuracy:2400,timestamp:now+1000};
  assert.equal(chooseDeviceFix(fix,network,now+1000),fix);
});
test('new device movement is followed rather than holding an old precise fix',()=>{
  const moved={...fix,lat:fix.lat+.01,accuracy:150,timestamp:now+1000};
  assert(locationDistance(fix,moved)>1000);
  assert.equal(chooseDeviceFix(fix,moved,now+1000),moved);
});
test('better but old fix cannot pin the user indefinitely',()=>{
  const incoming={...fix,accuracy:2400,timestamp:now+LOCATION_REFRESH_MS+1};
  assert.equal(chooseDeviceFix(fix,incoming,incoming.timestamp),incoming);
});
test('out-of-order, invalid, stale and future device readings are rejected',()=>{
  assert.equal(chooseDeviceFix(fix,{...fix,timestamp:now-1000},now),fix);
  for(const reading of [position(NaN),position(91),position(-7,181),position(-7,112,0),position(-7,112,20,now-30001),position(-7,112,20,now+5001)])assert.equal(readDeviceFix(reading,now),null);
});
test('a stationary valid fix remains useful while periodic refresh is pending',()=>{
  assert.equal(freshDeviceFix(fix,now+60000),true);
  assert.equal(freshDeviceFix(fix,now+120001),false);
  assert.equal(freshDeviceFix(null,now),false);
});
