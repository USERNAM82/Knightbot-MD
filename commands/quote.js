const { fetchShizoText } = require('../lib/commandUtils');

async function quoteCommand(sock, chatId, message) {
    await fetchShizoText(sock, chatId, message, 'texts/quotes', 'quote');
}

module.exports = quoteCommand;
