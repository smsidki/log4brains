module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  setupFiles: [require.resolve("./jest-node-protocol-setup")]
};
