import assert from 'node:assert/strict';

function deepMatch(actual, expected, path = 'value') {
  if (expected && expected.__any) {
    const ctor = expected.ctor;
    if (ctor === String) assert.strictEqual(typeof actual, 'string', `${path} should be a string`);
    else if (ctor === Number) assert.strictEqual(typeof actual, 'number', `${path} should be a number`);
    else if (ctor === Boolean) assert.strictEqual(typeof actual, 'boolean', `${path} should be a boolean`);
    else assert.ok(actual instanceof ctor, `${path} should be an instance of ${ctor.name}`);
    return;
  }

  if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual), `${path} should be an array`);
    assert.strictEqual(actual.length, expected.length, `${path} should have ${expected.length} item(s)`);
    expected.forEach((item, index) => deepMatch(actual[index], item, `${path}[${index}]`));
    return;
  }

  if (expected && typeof expected === 'object') {
    assert.ok(actual && typeof actual === 'object', `${path} should be an object`);
    for (const [key, value] of Object.entries(expected)) {
      deepMatch(actual[key], value, `${path}.${key}`);
    }
    return;
  }

  assert.deepStrictEqual(actual, expected, `${path} mismatch`);
}

/**
 * A tiny Vitest-style expect() built on node:assert so the tests read nicely
 * without pulling a bundler-based test runner into this environment.
 */
export function expect(actual) {
  const matchers = {
    toBe: (expected) => assert.strictEqual(actual, expected),
    toEqual: (expected) => assert.deepStrictEqual(actual, expected),
    toMatch: (pattern) => assert.match(String(actual), pattern),
    toContain: (needle) => {
      assert.ok(String(actual).includes(String(needle)), `Expected "${actual}" to contain "${needle}"`);
    },
    toBeTruthy: () => assert.ok(actual, `Expected ${JSON.stringify(actual)} to be truthy`),
    toBeFalsy: () => assert.ok(!actual, `Expected ${JSON.stringify(actual)} to be falsy`),
    toBeNull: () => assert.strictEqual(actual, null),
    toBeUndefined: () => assert.strictEqual(actual, undefined),
    toHaveLength: (length) => assert.strictEqual(actual?.length, length),
    toBeGreaterThan: (value) => assert.ok(actual > value, `Expected ${actual} > ${value}`),
    toBeGreaterThanOrEqual: (value) => assert.ok(actual >= value, `Expected ${actual} >= ${value}`),
    toBeLessThan: (value) => assert.ok(actual < value, `Expected ${actual} < ${value}`),
    toMatchObject: (expected) => deepMatch(actual, expected),
  };

  matchers.not = {
    toBe: (expected) => assert.notStrictEqual(actual, expected),
    toEqual: (expected) => assert.notDeepStrictEqual(actual, expected),
  };

  return matchers;
}

expect.any = (ctor) => ({ __any: true, ctor });

export { assert };
