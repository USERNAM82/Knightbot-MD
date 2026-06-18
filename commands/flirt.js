const { fetchShizoText } = require('../lib/commandUtils');

async function flirtCommand(sock, chatId, message) {
    await fetchShizoText(sock, chatId, message, 'texts/flirt', 'flirt message');
}

module.exports = { flirtCommand };
