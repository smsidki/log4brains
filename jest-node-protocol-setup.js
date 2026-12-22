// Jest 26 predates Node's `node:` builtin specifier protocol (used by simple-git v4)
["child_process", "events", "path"].forEach((mod) => {
  jest.mock(`node:${mod}`, () => jest.requireActual(mod), { virtual: true });
});
