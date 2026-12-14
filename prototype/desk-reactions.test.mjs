import { test } from "node:test";
import assert from "node:assert/strict";
import { contactTime, createDeskReactions } from "./desk-reactions.mjs";

test("three taps trigger a single contact, hold the cracks, and ease back to typing", () => {
  const desk = createDeskReactions();
  const typing = desk.frame(0);
  assert.equal(desk.tap(1), 1);
  assert.equal(desk.frame(1.5).line, "Yeah?");
  assert.equal(desk.tap(1.7), 2);
  assert.equal(desk.frame(2.4).hand, 1);
  const interrupted = desk.frame(2.5);
  assert.equal(desk.tap(2.5), 3);
  for (const key of ["turn", "nod", "tilt", "hand"]) {
    assert.equal(desk.frame(2.5)[key], interrupted[key]);
  }
  const impact = 2.5 + contactTime;
  const windup = desk.frame(impact - 0.12);
  assert.ok(windup.lean > 0.7 && windup.reach < 0.6);
  assert.equal(windup.glass, 0);
  assert.equal(desk.tap(impact - 0.1), 0);
  const hit = desk.frame(impact + 0.001);
  assert.equal(hit.reach, 1);
  assert.equal(hit.glass, 1);
  assert.ok(hit.shock > 0.99);
  assert.equal(hit.line, "");
  const withdrawing = desk.frame(impact + 1);
  assert.equal(withdrawing.glass, 1);
  assert.equal(withdrawing.shock, 0);
  assert.ok(withdrawing.reach < 1);
  assert.deepEqual(desk.frame(6.5), typing);
  assert.equal(desk.tap(7), 1);
});

test("pauses between visits and changing sections break the tap sequence", () => {
  const desk = createDeskReactions();
  desk.tap(0);
  assert.equal(desk.tap(5), 1);
  desk.tap(5.1);
  desk.tap(5.2);
  assert.equal(desk.frame(6.4).glass, 1);
  desk.reset();
  assert.equal(desk.frame(6.4).glass, 0);
  assert.equal(desk.tap(6.5), 1);
});

test("the cat wakes with the lamp off and settles without jumping on a quick toggle", () => {
  const desk = createDeskReactions();
  assert.equal(desk.frame(0).cat, 0);
  desk.lamp(false, 1);
  const halfway = desk.frame(1.55).cat;
  assert.ok(halfway > 0 && halfway < 1);
  desk.lamp(true, 1.55);
  assert.equal(desk.frame(1.55).cat, halfway);
  assert.equal(desk.frame(2).cat, 0);
  desk.lamp(false, 3);
  assert.equal(desk.frame(3.8).surprise, 1);
  assert.ok(desk.frame(4).surprise < desk.frame(4.4).surprise);
  assert.equal(desk.frame(6).surprise, 0);
  desk.pet(6);
  assert.equal(desk.frame(6.5).purr, 1);
  assert.equal(desk.frame(8).purr, 0);
  assert.equal(desk.frame(8).comet, 1);
  assert.equal(desk.frame(9).comet, 0);
  desk.reset();
  assert.equal(desk.frame(9).cat, 1);
});

test("a stopped clock still allows the complete exchange, petting and reset", () => {
  const desk = createDeskReactions();
  desk.lamp(false, 0, true);
  assert.equal(desk.frame(0).cat, 1);
  desk.pet(0, true);
  assert.equal(desk.frame(0).purr, 1);
  assert.equal(desk.frame(0).comet, 1);
  desk.pet(0, true);
  assert.equal(desk.frame(0).purr, 0);
  for (let i = 1; i <= 3; i++) assert.equal(desk.tap(0, true), i);
  assert.equal(desk.frame(0).glass, 1);
  assert.equal(desk.frame(0).shock, 0);
  assert.equal(desk.tap(0, true), 0);
  assert.equal(desk.frame(0).glass, 0);
  desk.lamp(true, 0, true);
  assert.equal(desk.frame(0).cat, 0);
});

test("pausing after a finished reaction starts a fresh exchange", () => {
  const desk = createDeskReactions();
  desk.tap(0);
  desk.tap(0.1);
  desk.tap(0.2);
  assert.equal(desk.frame(5).lean, 0);
  assert.equal(desk.tap(5, true), 1);
  assert.equal(desk.frame(5).line, "Yeah?");
});

for (const lit of [true, false]) {
  test(`Dhumketu reacts at contact, then resumes ${lit ? "sleeping" : "watching in the dark"}`, () => {
    const desk = createDeskReactions();
    desk.lamp(lit, 0);
    desk.tap(3);
    desk.tap(3.1);
    assert.equal(desk.frame(3.19).startle, null);
    desk.tap(3.2);
    const afterContact = (seconds) => desk.frame(3.2 + contactTime + seconds);
    assert.equal(afterContact(-0.01).startle, null);

    const crouch = afterContact(0.065).startle;
    assert.ok(crouch.squash > 0.9);
    assert.equal(crouch.jump, 0);
    const leap = afterContact(0.235).startle;
    assert.ok(leap.jump > 0.12 && leap.shift < 0 && leap.puff > 0.9);
    assert.equal(leap.glance, 0);
    const landing = afterContact(0.43).startle;
    assert.equal(landing.jump, 0);
    assert.ok(landing.squash > 0.9 && landing.shift < leap.shift);
    assert.equal(afterContact(1.4).startle.glance, 1);
    assert.equal(afterContact(2.93).startle.alert, 0);
    const settled = afterContact(3.1);
    assert.equal(settled.startle, null);
    assert.equal(settled.cat, Number(!lit));
  });
}

test("leaving the desk or switching the lamp cancels the cat's reaction", () => {
  const desk = createDeskReactions();
  for (const cancel of [() => desk.reset(), () => desk.lamp(false, 0, true)]) {
    for (let i = 0; i < 3; i++) desk.tap(0, true);
    assert.equal(desk.frame(0).startle.alert, 1);
    cancel();
    assert.equal(desk.frame(0).startle, null);
  }
  assert.equal(desk.frame(0).cat, 1);
});
