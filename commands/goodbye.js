const { handleGoodbye } = require('../lib/welcome');
const { requireGroup, getMessageText } = require('../lib/commandUtils');

async function goodbyeCommand(sock, chatId, message, match) {
    if (!await requireGroup(sock, chatId)) return;

    const text = getMessageText(message);
    const matchText = text.split(' ').slice(1).join(' ');

    await handleGoodbye(sock, chatId, message, matchText);
}

module.exports = goodbyeCommand;
