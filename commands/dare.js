const { fetchShizoText } = require('../lib/commandUtils');

async function dareCommand(sock, chatId, message) {
    await fetchShizoText(sock, chatId, message, 'texts/dare', 'dare');
}

module.exports = { dareCommand };
