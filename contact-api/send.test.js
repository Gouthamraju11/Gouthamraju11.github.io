const test = require('node:test');
const assert = require('node:assert/strict');
const send = require('./api/send');
const origin = 'https://gouthamraju11.github.io';
const body = {name:'Test',email:'sender@example.com',subject:'Hello',message:'Test message'};
async function request(changes={}, method='POST', source=origin) {
  const response = {setHeader(){},status(code){this.code=code;return this},json(){},end(){}};
  await send({url:'/api/send',method,headers:{origin:source,'content-type':'application/json','x-real-ip':'192.0.2.1'},body:{...body,...changes}},response);
  return response.code;
}
test('contact route', async t=>{
  delete process.env.RESEND_API_KEY;
  assert.equal(await request({},'OPTIONS'),204);
  assert.equal(await request({},'GET'),405);
  assert.equal(await request({},'POST','https://example.org'),403);
  for(const data of [{name:'  '},{email:'bad'},{subject:'a\nb'},{message:'a'.repeat(5001)},{website:'spam'},{to:'other@example.com'}])
    assert.equal(await request(data),400);
  assert.equal(await request(),503);
  Object.assign(process.env,{RESEND_API_KEY:'fake',CONTACT_FROM:'from@example.com',CONTACT_TO:'owner@example.com'});
  const mock=t.mock.method(global,'fetch',async()=>Response.json({id:'mock'}));
  assert.equal(await request(),200);
  const payload=JSON.parse(mock.mock.calls[0].arguments[1].body);
  assert.equal(payload.reply_to,body.email);
  assert.deepEqual(payload.to,['owner@example.com']);
  mock.mock.mockImplementation(async()=>Response.json({},{status:403}));
  assert.equal(await request(),502);
  mock.mock.mockImplementation(async()=>{throw Error()});
  assert.equal(await request(),502);
  assert.equal(await request(),429);
});
