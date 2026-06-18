const { fetchShizoText } = require('../lib/commandUtils');

async function goodnightCommand(sock, chatId, message) {
    await fetchShizoText(sock, chatId, message, 'texts/lovenight', 'goodnight message');
}

module.exports = { goodnightCommand };
