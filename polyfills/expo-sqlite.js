

const POLYFILL_TAG = 'expo-sqlite-polyfill:expo-go';

function createNoopDatabase() {
  return {
    tag: POLYFILL_TAG,
    execSync() {},
    runSync() {},
    getFirstSync() {
      return null;
    },
    getAllSync() {
      return [];
    },
    withTransactionSync(task) {
      if (typeof task === 'function') task();
    },
  };
}

module.exports = {
  POLYFILL_TAG,
  openDatabaseSync: () => createNoopDatabase(),
};
