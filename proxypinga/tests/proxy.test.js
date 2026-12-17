import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../web/public/sw.js', import.meta.url), 'utf8');
const extra = [{ urls: 'turn:localhost:3478', username: 'test', credential: 'test' }];
let calls = 0;
const worker = vm.createContext({
  URL, Response, Headers, importScripts() {}, self: { addEventListener() {} },
  $scramjetLoadWorker: () => ({ ScramjetServiceWorker: class {} }),
  fetch: async () => { calls++; return Response.json({ iceServers: extra }); },
});
vm.runInContext(source, worker);
const request = url => ({ mode: 'navigate', url: 'https://proxy.test/scramjet/' + encodeURIComponent(url) });
const html = () => new Response('<html><head></head></html>', { headers: { 'content-type': 'text/html' } });

test('SteamDB conserva el documento y no solicita TURN', async () => {
  for (const path of ['/charts/', '/app/730/charts/', '/app/570/']) {
    const doc = html();
    assert.equal(await worker.conTurn(doc, request('https://steamdb.info' + path)), doc);
  }
  assert.equal(calls, 0);
});

test('TURN persiste en la reconfiguración y al invertir el rol sin duplicarse', async () => {
  const response = await worker.conTurn(html(), request('https://www.haxball.com/play'));
  const code = (await response.text()).match(/<script>([\s\S]+?)<\/script>/)[1];
  class Peer {
    constructor(config) { this.config = config; }
    setConfiguration(config) { this.config = config; }
  }
  const self = { RTCPeerConnection: Peer, webkitRTCPeerConnection: Peer };
  vm.runInNewContext(code, { self });
  const config = Object.freeze({ iceServers: [{ urls: 'stun:localhost' }], iceTransportPolicy: 'relay' });
  const peer = new self.RTCPeerConnection(config);
  assert.equal(peer.config.iceServers.length, 2);
  assert.equal(peer.config.iceTransportPolicy, 'relay');
  peer.setConfiguration({ iceServers: peer.config.iceServers.map(s => ({ ...s, urls: [s.urls] })) });
  assert.equal(peer.config.iceServers.length, 2);
  peer.setConfiguration({ iceServers: [] });
  assert.equal(peer.config.iceServers[0].urls, extra[0].urls);
  assert.equal(new self.webkitRTCPeerConnection().config.iceServers.length, 1);
});
