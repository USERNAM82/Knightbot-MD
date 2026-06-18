const { requireAdmin, formatMention } = require('../lib/commandUtils');

async function tagAllCommand(sock, chatId, senderId) {
    try {
        const allowed = await requireAdmin(sock, chatId, senderId, {
            commandName: '.tagall command',
        });
        if (!allowed) return;

        const groupMetadata = await sock.groupMetadata(chatId);
        const participants = groupMetadata.participants;

        if (!participants || participants.length === 0) {
            await sock.sendMessage(chatId, { text: 'No participants found in the group.' });
            return;
        }

        let message = '\u{1F50A} *Group Members:*\n\n';
        participants.forEach(participant => {
            message += `${formatMention(participant.id)}\n`;
        });

        await sock.sendMessage(chatId, {
            text: message,
            mentions: participants.map(p => p.id)
        });

    } catch (error) {
        console.error('Error in tagall command:', error);
        await sock.sendMessage(chatId, { text: 'Failed to tag all members.' });
    }
}

module.exports = tagAllCommand;
