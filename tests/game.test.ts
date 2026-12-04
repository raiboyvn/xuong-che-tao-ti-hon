import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LEVELS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH, WORLDS } from '../frontend/src/data/levels.ts';
import { PIPE_LEVELS } from '../frontend/src/data/pipeLevels.ts';
import { PIXEL_TEMPLATES } from '../frontend/src/data/pixelTemplates.ts';
import { computeRuleTapStars, generateRuleBoard, TAP_RULES } from '../frontend/src/utils/ruleTapLogic.ts';
import { WORKSHOP_ITEMS } from '../frontend/src/data/workshopItems.ts';
import {
  generateParentalChallenge,
  verifyParentalAnswer,
} from '../frontend/src/utils/parentalGate.ts';

test('LEVELS has 15 levels across 3 worlds covering all 3 creative/logic/reflex modes', () => {
  assert.equal(LEVELS.length, 15, 'Should have 15 levels across 3 worlds');
  for (const world of WORLDS) {
    const count = LEVELS.filter((l) => l.worldName === world).length;
    assert.equal(count, 5, `World "${world}" should have 5 levels`);
  }

  const ids = new Set(LEVELS.map((l) => l.id));
  assert.equal(ids.size, LEVELS.length, 'Level IDs must be unique');

  const modes = new Set(LEVELS.map((l) => l.mode));
  assert.ok(modes.has('draw'), 'Must include draw physics mode');
  assert.ok(modes.has('reflex-puzzle'), 'Must include reflex-puzzle mode');
  assert.ok(modes.has('speed-catch'), 'Must include speed-catch mini-game mode');

  for (const level of LEVELS) {
    if (level.mode === 'draw' || level.mode === 'reflex-puzzle') {
      assert.ok(level.start, `Level ${level.id} missing start point`);
      assert.ok(level.goal, `Level ${level.id} missing goal point`);
      assert.ok(
        level.start.x > 0 && level.start.x < VIRTUAL_WIDTH && level.start.y > 0 && level.start.y < VIRTUAL_HEIGHT,
        `Level ${level.id} start point out of bounds`
      );
      assert.ok(
        level.goal.x > 0 && level.goal.x < VIRTUAL_WIDTH && level.goal.y > 0 && level.goal.y < VIRTUAL_HEIGHT,
        `Level ${level.id} goal point out of bounds`
      );
      assert.equal(level.stars?.length, 3, `Level ${level.id} should have 3 collectible stars`);
    }
    if (level.mode === 'reflex-puzzle') {
      assert.ok(
        level.platforms?.some((p) => p.kind === 'bounce'),
        `Reflex level ${level.id} must have a bounce platform`
      );
    }
    if (level.mode === 'speed-catch') {
      assert.ok((level.durationSec ?? 0) >= 15, 'Speed-catch should last at least 15 seconds');
      assert.ok((level.targetScore ?? 0) > 0, 'Speed-catch must define a positive targetScore');
    }
  }
});

test('WORKSHOP_ITEMS has free defaults and unique unlockables', () => {
  const ids = new Set(WORKSHOP_ITEMS.map((i) => i.id));
  assert.equal(ids.size, WORKSHOP_ITEMS.length, 'Workshop item IDs must be unique');
  assert.ok(
    WORKSHOP_ITEMS.some((i) => i.type === 'color' && i.cost === 0),
    'Must have a free default color'
  );
  assert.ok(
    WORKSHOP_ITEMS.some((i) => i.type === 'hat' && i.cost === 0),
    'Must have a free default hat'
  );
});

test('Parental Gate generates valid Vietnamese word-math challenges and verifies answers', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const ch = generateParentalChallenge(seed);
    assert.ok(ch.questionText.includes('bằng mấy?'), 'Question should be in Vietnamese');
    assert.equal(ch.options.length, 4, 'Should provide 4 options');
    assert.equal(new Set(ch.options).size, 4, 'Options must be distinct');
    assert.ok(ch.options.includes(ch.answer), 'Options must include the correct answer');
    assert.equal(verifyParentalAnswer(ch, ch.answer), true);
    assert.equal(verifyParentalAnswer(ch, ch.answer + 99), false);
  }
});

test('PIPE_LEVELS has 5 valid non-overlapping levels from 4x4 to 5x5', () => {
  assert.equal(PIPE_LEVELS.length, 5, 'Should have 5 Pipe Connect levels');
  for (const lvl of PIPE_LEVELS) {
    assert.ok(lvl.gridSize >= 4 && lvl.gridSize <= 5, `Level ${lvl.id} gridSize should be 4 or 5`);
    const occupied = new Set<string>();
    for (const pair of lvl.pairs) {
      for (const [r, c] of [pair.start, pair.end]) {
        assert.ok(r >= 0 && r < lvl.gridSize && c >= 0 && c < lvl.gridSize, 'Endpoint in bounds');
        const key = `${r},${c}`;
        assert.ok(!occupied.has(key), `Duplicate endpoint at ${key} in pipe level ${lvl.id}`);
        occupied.add(key);
      }
    }
  }
});

test('Rule Tap generates 9-tile boards with at least 2 matching targets per rule', () => {
  assert.ok(TAP_RULES.length >= 6, 'Should have at least 6 dynamic tap rules');
  for (const rule of TAP_RULES) {
    const board = generateRuleBoard(rule);
    assert.equal(board.length, 9, 'Board must have 9 tiles');
    const matches = board.filter(rule.matches).length;
    assert.ok(matches >= 2, `Rule ${rule.id} should guarantee >= 2 matching tiles`);
  }
  assert.equal(computeRuleTapStars(16), 3);
  assert.equal(computeRuleTapStars(10), 2);
  assert.equal(computeRuleTapStars(5), 1);
});

test('PIXEL_TEMPLATES has 4 valid 8x8 templates (64 cells each)', () => {
  assert.equal(PIXEL_TEMPLATES.length, 4, 'Should have 4 pixel templates');
  for (const tpl of PIXEL_TEMPLATES) {
    assert.equal(tpl.cells.length, 64, `Template ${tpl.id} must have 64 cells`);
    assert.ok(tpl.cells.some((c) => c !== ''), `Template ${tpl.id} cannot be blank`);
  }
});

test('All 12 native Android WAV sound files exist with valid RIFF/WAVE headers', () => {
  const soundsDir = path.resolve('frontend/assets/sounds');
  const expected = [
    'tap.wav',
    'draw.wav',
    'star.wav',
    'bounce.wav',
    'win.wav',
    'retry.wav',
    'unlock.wav',
    'zap.wav',
    'note_0.wav',
    'note_1.wav',
    'note_2.wav',
    'note_3.wav',
    'bgm.wav',
  ];
  for (const file of expected) {
    const full = path.join(soundsDir, file);
    assert.ok(fs.existsSync(full), `Missing WAV file: ${file}`);
    const header = fs.readFileSync(full).subarray(0, 12);
    assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF', `${file} must start with RIFF`);
    assert.equal(header.subarray(8, 12).toString('ascii'), 'WAVE', `${file} must have WAVE header`);
  }
});

test('EAS build config and custom PNG icon/splash assets exist', () => {
  const easPath = path.resolve('frontend/eas.json');
  assert.ok(fs.existsSync(easPath), 'Missing frontend/eas.json');
  const eas = JSON.parse(fs.readFileSync(easPath, 'utf8'));
  assert.equal(eas.build.preview.android.buildType, 'apk', 'Preview profile must build APK');
  assert.equal(eas.build.production.android.buildType, 'app-bundle', 'Production profile must build AAB');

  for (const img of ['icon.png', 'android-icon-foreground.png', 'splash-icon.png', 'favicon.png']) {
    const full = path.resolve('frontend/assets', img);
    assert.ok(fs.existsSync(full), `Missing PNG asset: ${img}`);
    const sig = fs.readFileSync(full).subarray(0, 4);
    assert.deepEqual(Array.from(sig), [0x89, 0x50, 0x4e, 0x47], `${img} must be a valid PNG`);
  }
});
