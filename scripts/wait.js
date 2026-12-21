// SPDX-License-Identifier: Apache-2.0

const { setTimeout: delay } = require('node:timers/promises');

module.exports = async function waitFor(description, query) {
    const deadline = Date.now() + 15000;
    do {
        const result = await query();
        if (result) {
            return result;
        }
        await delay(50);
    } while (Date.now() < deadline);
    throw new Error('Timed out waiting for ' + description);
};
