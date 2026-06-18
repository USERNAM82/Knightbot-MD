const { handleWelcome } = require('../lib/welcome');
const { requireGroup, getMessageText } = require('../lib/commandUtils');

async function welcomeCommand(sock, chatId, message, match) {
    if (!await requireGroup(sock, chatId)) return;

    const text = getMessageText(message);
    const matchText = text.split(' ').slice(1).join(' ');

    await handleWelcome(sock, chatId, message, matchText);
}

module.exports = welcomeCommand;
