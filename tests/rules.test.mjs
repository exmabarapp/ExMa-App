// Prüft die Firestore-Regeln der ExMa-Bar-App gegen typische Angriffe und Normalfälle.
// Läuft nur im Emulator mit Testdaten, nie gegen echte Daten (Action „Regeln prüfen“).
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-exma', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    await setDoc(doc(d, 'team/liste'), { mails: ['team@exma.test'] });
    await setDoc(doc(d, 'live/stats'), { h_bier: 5, h_mische: 0, h_shot: 0, s_bier: 50, s_mische: 0, s_shot: 0, m_24: 10, m_25: 0, m_26: 0 });
    await setDoc(doc(d, 'casino/g1'), { name: 'Gast Eins', stg: 'BK', mat: '24', chips: 500, at: Timestamp.fromMillis(Date.now() - 600000) });
    await setDoc(doc(d, 'adventName/g1'), { name: 'Gast Eins', stg: 'BK', mat: '24' });
    await setDoc(doc(d, 'beerpong/b1'), { name: 'Alt', cups: 10, ms: 20000, at: Timestamp.now(), uid: 'g1', monat: '2020-01' });
  });
});
const gast = (uid = 'g1') => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const team = () => env.authenticatedContext('t1', { email: 'team@exma.test', firebase: { sign_in_provider: 'password' } }).firestore();
const fremdTeam = () => env.authenticatedContext('t2', { email: 'angreifer@x.test', firebase: { sign_in_provider: 'password' } }).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const D = (db, p) => doc(db, p);
const monat = () => { const p = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit' }).formatToParts(new Date()); return p.find(x => x.type === 'year').value + '-' + p.find(x => x.type === 'month').value; };

test('ohne Anmeldung ist nur Lesen der öffentlichen Listen erlaubt', async () => {
  await assertSucceeds(getDoc(D(anon(), 'beerpong/b1')));
  await assertSucceeds(getDoc(D(anon(), 'live/stats')));
  await assertFails(setDoc(D(anon(), 'beerpong/neu'), { name: 'X', cups: 1, ms: 5000, at: serverTimestamp(), uid: 'x', monat: monat() }));
  await assertFails(getDoc(D(anon(), 'team/liste')));
  await assertFails(getDoc(D(anon(), 'adventName/g1')));
});

test('unbekannte Sammlungen sind gesperrt', async () => {
  await assertFails(getDoc(D(gast(), 'geheim/x')));
  await assertFails(setDoc(D(gast(), 'geheim/g1'), { a: 1 }));
  await assertFails(setDoc(D(team(), 'geheim/t1'), { a: 1 }));
});

test('Team-Liste: nur das Team liest, niemand schreibt', async () => {
  await assertSucceeds(getDoc(D(team(), 'team/liste')));
  await assertFails(getDoc(D(gast(), 'team/liste')));
  await assertFails(setDoc(D(team(), 'team/liste'), { mails: ['team@exma.test', 'neu@x.test'] }));
  await assertFails(setDoc(D(gast(), 'team/liste'), { mails: ['g@x.test'] }));
});

test('Team-Rechte nur mit E-Mail aus der Liste und Passwort-Anmeldung', async () => {
  await assertSucceeds(deleteDoc(D(team(), 'beerpong/b1')));
  await assertFails(deleteDoc(D(fremdTeam(), 'beerpong/b1')));
  await assertFails(deleteDoc(D(gast(), 'beerpong/b1')));
  const anonMitMail = env.authenticatedContext('t3', { email: 'team@exma.test', firebase: { sign_in_provider: 'anonymous' } }).firestore();
  await assertFails(deleteDoc(D(anonMitMail, 'beerpong/b1')));
});

test('Beerpong: gültiger Eintrag, Grenzen und Betrug', async () => {
  const e = (o = {}) => ({ name: 'Gast Eins', cups: 20, ms: 60000, at: serverTimestamp(), uid: 'g1', monat: monat(), ...o });
  await assertSucceeds(setDoc(D(gast(), 'beerpong/neu1'), e()));
  await assertSucceeds(setDoc(D(gast(), 'beerpong/neu2'), e({ cups: 301, ms: 524000 })));
  await assertFails(setDoc(D(gast(), 'beerpong/x1'), e({ cups: 1001, ms: 2000000 })));
  await assertFails(setDoc(D(gast(), 'beerpong/x2'), e({ cups: 20, ms: 1000 })));         // zu schnell (unter 1,5 s pro Becher)
  await assertFails(setDoc(D(gast(), 'beerpong/x3'), e({ uid: 'anderer' })));
  await assertFails(setDoc(D(gast(), 'beerpong/x4'), e({ extra: 1 })));
  await assertFails(setDoc(D(gast(), 'beerpong/x5'), e({ monat: '2020-01' })));
  await assertFails(setDoc(D(gast(), 'beerpong/x6'), e({ name: '' })));
  await assertFails(setDoc(D(gast(), 'beerpong/x7'), e({ name: 'x'.repeat(17) })));
  await assertFails(setDoc(D(gast(), 'beerpong/x8'), e({ at: Timestamp.fromMillis(1) })));
  await assertFails(setDoc(D(gast(), 'beerpong/x9'), e({ cups: -1 })));
  await assertFails(updateDoc(D(gast(), 'beerpong/b1'), { cups: 999 }));
});

test('Busfahrer und Zapfmeister: Grenzen', async () => {
  const b = (o = {}) => ({ name: 'G', score: 10, at: serverTimestamp(), uid: 'g1', monat: monat(), ...o });
  await assertSucceeds(setDoc(D(gast(), 'busfahrer/n1'), b()));
  await assertFails(setDoc(D(gast(), 'busfahrer/n2'), b({ score: 52 })));
  await assertFails(setDoc(D(gast(), 'busfahrer/n3'), b({ score: 0 })));
  const z = (o = {}) => ({ name: 'G', score: 950, glasses: 10, at: serverTimestamp(), uid: 'g1', monat: monat(), ...o });
  await assertSucceeds(setDoc(D(gast(), 'zapfmeister/n1'), z()));
  await assertFails(setDoc(D(gast(), 'zapfmeister/n2'), z({ score: 1001 })));
  await assertFails(setDoc(D(gast(), 'zapfmeister/n3'), z({ score: 800 })));
  await assertFails(setDoc(D(gast(), 'zapfmeister/n4'), z({ glasses: 2001, score: 190000 })));
});

test('Casino: nur der eigene Eintrag, Grenzen, Sperrzeit', async () => {
  const c = (o = {}) => ({ name: 'Neu Gast', stg: 'BK', mat: '25', chips: 1000, at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(D(gast('g2'), 'casinoTest/g2'), c()));
  await assertSucceeds(setDoc(D(gast('g1'), 'casino/g1'), c({ chips: 800 })));                     // alter Eintrag ist über 5 s her
  await assertFails(setDoc(D(gast('g3'), 'casino/g1'), c()));                                      // fremde Kennung
  await assertFails(setDoc(D(gast('g4'), 'casino/g4'), c({ chips: 1000001 })));
  await assertFails(setDoc(D(gast('g4'), 'casino/g4'), c({ chips: -5 })));
  await assertFails(setDoc(D(gast('g4'), 'casino/g4'), c({ name: 'x' })));
  await assertFails(setDoc(D(gast('g4'), 'casino/g4'), c({ mat: '99' })));
  await assertFails(setDoc(D(gast('g4'), 'casino/g4'), c({ extra: 1 })));
  await assertFails(setDoc(D(gast('g4'), 'casino/g4'), c({ at: Timestamp.fromMillis(1) })));
  await assertFails(deleteDoc(D(gast('g2'), 'casino/g1')));
  await assertSucceeds(deleteDoc(D(team(), 'casino/g1')));
  // zweite Änderung direkt hintereinander: nur alle 5 Sekunden
  await assertSucceeds(setDoc(D(gast('g5'), 'casino/g5'), c()));
  await assertFails(setDoc(D(gast('g5'), 'casino/g5'), c({ chips: 1200 })));
});

test('Drinks: genau ein Getränk, Sperrzeit, kein Fälschen', async () => {
  const db = gast('g1');
  const eins = async (felder) => { const b = writeBatch(db); b.set(D(db, 'gaeste/g1'), { letzter: serverTimestamp() }); b.update(D(db, 'live/stats'), felder); return b.commit(); };
  await assertSucceeds(eins({ h_bier: 6, s_bier: 51, m_24: 11 }));
  await assertFails(eins({ h_bier: 7, s_bier: 52, m_24: 12 }));                                   // zu schnell hintereinander (20 s)
  const db2 = gast('g2');
  const b = writeBatch(db2); b.set(D(db2, 'gaeste/g2'), { letzter: serverTimestamp() }); b.update(D(db2, 'live/stats'), { h_bier: 105, s_bier: 150, m_24: 110 });
  await assertFails(b.commit());                                                                  // +100 statt +1
  await assertFails(updateDoc(D(gast('g3'), 'live/stats'), { h_bier: 6, s_bier: 51, m_24: 11 })); // ohne Gast-Zeitstempel
  await assertFails(updateDoc(D(gast('g3'), 'live/stats'), { h_bier: 0 }));
  await assertSucceeds(updateDoc(D(team(), 'live/stats'), { h_bier: 0 }));
  await assertFails(deleteDoc(D(team(), 'live/stats')));
});

test('Adventskalender: Anmeldung, Fremdzugriff, Team-Bereiche', async () => {
  const n = (o = {}) => ({ name: 'Neu Gast', stg: 'BK', mat: '26', ...o });
  await assertSucceeds(setDoc(D(gast('g2'), 'adventName/g2'), n()));
  await assertFails(setDoc(D(gast('g2'), 'adventName/g1'), n()));
  await assertFails(setDoc(D(gast('g2'), 'adventName/g2'), n({ mat: 'xx' })));
  await assertFails(setDoc(D(gast('g2'), 'adventName/g2'), n({ extra: 1 })));
  await assertFails(getDoc(D(gast('g2'), 'adventName/g1')));
  await assertSucceeds(getDoc(D(gast('g1'), 'adventName/g1')));
  await assertSucceeds(getDoc(D(team(), 'adventName/g1')));
  for (const p of ['advent/t1', 'adventEinl/g1_1', 'adventZiehung/finale', 'adventGewinn/g1', 'musikSperre/x', 'turnier/t']) {
    await assertFails(setDoc(D(gast(), p), { a: 1 }));
    await assertFails(setDoc(D(fremdTeam(), p), { a: 1 }));
  }
  await assertFails(getDoc(D(gast(), 'advent/t25')));
  await assertFails(getDoc(D(gast(), 'advent/t99')));
  await assertFails(getDoc(D(gast('g2'), 'adventGewinn/g1')));
  await assertFails(getDoc(D(gast(), 'adventEinl/anderer_3')));
});

test('Lose: fremde Dokumente und Rad-Eintrag nur mit r:1 bis r:5', async () => {
  // Zeitfenster (Dezember 2026) lässt sich im Emulator nicht erzwingen – deshalb nur Dinge, die immer gelten müssen
  await assertFails(setDoc(D(gast('g2'), 'adventT/g1'), { o: { 18: serverTimestamp() }, c: {} }));
  await assertFails(setDoc(D(gast('g1'), 'adventT/g1'), { o: {}, c: { 18: { at: serverTimestamp(), ref: 'r:99' } } }));
  await assertFails(setDoc(D(gast('g1'), 'adventT/g1'), { o: { 18: serverTimestamp(), 19: serverTimestamp() }, c: {} }));
  await assertFails(deleteDoc(D(gast('g1'), 'adventT/g1')));
});

test('Push, Wünsche, Musik', async () => {
  const hex = 'a'.repeat(32);
  await assertSucceeds(setDoc(D(gast(), 'push/' + hex), { t: 'x'.repeat(30), at: serverTimestamp() }));
  await assertFails(setDoc(D(gast(), 'push/abc'), { t: 'x'.repeat(30), at: serverTimestamp() }));
  await assertFails(setDoc(D(gast(), 'push/' + 'b'.repeat(32)), { t: 'kurz', at: serverTimestamp() }));
  await assertFails(getDoc(D(gast(), 'push/' + hex)));
  await assertSucceeds(getDoc(D(team(), 'push/' + hex)));
  const w = (o = {}) => ({ art: 'Drink', wunsch: 'Ein Moscow Mule bitte', name: 'G', studiengang: 'BK', at: serverTimestamp(), ...o });
  await assertSucceeds(setDoc(D(gast(), 'wuensche/w1'), w()));
  await assertFails(setDoc(D(gast(), 'wuensche/w2'), w({ art: 'Hack' })));
  await assertFails(setDoc(D(gast(), 'wuensche/w3'), w({ wunsch: 'x' })));
  await assertFails(getDoc(D(gast(), 'wuensche/w1')));
  await assertSucceeds(getDoc(D(team(), 'wuensche/w1')));
  await assertFails(setDoc(D(gast(), 'musikSperre/song'), { a: 1 }));
  await assertSucceeds(getDoc(D(gast(), 'musikSperre/song')));
  await assertFails(getDoc(D(gast(), 'musikSperreInfo/song')));
});

test('Angriffssimulation: 1000 zufällige Schreibversuche auf Team-Bereiche', async () => {
  const ziele = ['team/liste', 'advent/t5', 'adventEinl/x_1', 'adventZiehung/finale', 'adventGewinn/g1', 'turnier/t1', 'musikSperre/s', 'musikSperreInfo/s', 'nutzung/2020-01-01_0x', 'geheim/g1'];
  const zufall = () => { const r = [() => 1e9, () => -1, () => 'x'.repeat(1 + Math.floor(Math.random() * 500)), () => true, () => null, () => ({ a: { b: 1 } }), () => [1, 2, 3], () => serverTimestamp()]; return r[Math.floor(Math.random() * r.length)](); };
  const felder = ['name', 'mails', 'ch', 'chips', 'o', 'c', 'abgeholt', 'ok', 'w', 'last', 'm', 'at', 'uid', 'score', 'cups', 'monat', 'xl'];
  const wer = [gast('g1'), fremdTeam(), anon()];
  let versuche = 0;
  for (let i = 0; i < 1000; i++) {
    const db = wer[i % wer.length], pfad = ziele[Math.floor(Math.random() * ziele.length)];
    const daten = {}; for (let k = 0, n = 1 + Math.floor(Math.random() * 5); k < n; k++) daten[felder[Math.floor(Math.random() * felder.length)]] = zufall();
    const op = i % 3;
    if (op === 0) await assertFails(setDoc(D(db, pfad), daten));
    else if (op === 1) await assertFails(deleteDoc(D(db, pfad)));
    else await assertFails(updateDoc(D(db, pfad), daten));
    versuche++;
  }
  console.log('Angriffsversuche abgewehrt:', versuche);
});

test('Angriffssimulation: Casino-Chips und Bestenlisten mit zufälligen Werten', async () => {
  let ok = 0;
  for (let i = 0; i < 200; i++) {
    const chips = [1000001, 1e12, -1, 1.5, '999', null, NaN][i % 7];
    try { await assertFails(setDoc(D(gast('z' + i), 'casino/z' + i), { name: 'Zufall', stg: 'BK', mat: '24', chips, at: serverTimestamp() })); ok++; } catch (e) { throw new Error('Casino-Wert ' + String(chips) + ' wurde erlaubt'); }
  }
  for (let i = 0; i < 100; i++) {
    const cups = [1001, 1e9, -3, 2.5, '5', null][i % 6];
    await assertFails(setDoc(D(gast('z' + i), 'beerpong/z' + i), { name: 'Z', cups, ms: 1e9, at: serverTimestamp(), uid: 'z' + i, monat: monat() }));
    ok++;
  }
  console.log('Zusätzliche Fälle abgewehrt:', ok);
});

test('Eigene Daten löschen: nur die eigenen, Lose bleiben', async () => {
  await assertSucceeds(deleteDoc(D(gast('g1'), 'adventName/g1')));
  await assertSucceeds(deleteDoc(D(gast('g1'), 'casino/g1')));
  await assertSucceeds(deleteDoc(D(gast('g1'), 'beerpong/b1')));            // Eintrag trägt uid g1
  await assertFails(deleteDoc(D(gast('g2'), 'adventName/g1')));
  await assertFails(deleteDoc(D(gast('g2'), 'casino/g1')));
  await assertFails(deleteDoc(D(gast('g2'), 'beerpong/b1')));
  await assertFails(deleteDoc(D(gast('g1'), 'adventT/g1')));                 // Lose nie
  await assertFails(deleteDoc(D(gast('g1'), 'live/stats')));
});
