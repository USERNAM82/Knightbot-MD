const { fetchShizoText } = require('../lib/commandUtils');

async function truthCommand(sock, chatId, message) {
    await fetchShizoText(sock, chatId, message, 'texts/truth', 'truth');
}

module.exports = { truthCommand };
