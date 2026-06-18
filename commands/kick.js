const { requireAdmin, getTargetUser, formatMention } = require('../lib/commandUtils');

async function kickCommand(sock, chatId, senderId, mentionedJids, message) {
    const isOwner = message.key.fromMe;
    if (!isOwner) {
        const allowed = await requireAdmin(sock, chatId, senderId, {
            commandName: 'kick command',
            quotedMessage: message,
        });
        if (!allowed) return;
    }

    const usersToKick = getTargetUser(message, { mentionedJids, multiple: true });

    if (usersToKick.length === 0) {
        await sock.sendMessage(chatId, {
            text: 'Please mention the user or reply to their message to kick!'
        }, { quoted: message });
        return;
    }

    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    if (usersToKick.includes(botId)) {
        await sock.sendMessage(chatId, {
            text: "I can't kick myself! \u{1F916}"
        }, { quoted: message });
        return;
    }

    try {
        await sock.groupParticipantsUpdate(chatId, usersToKick, "remove");

        const usernames = usersToKick.map(formatMention);

        await sock.sendMessage(chatId, {
            text: `${usernames.join(', ')} has been kicked successfully!`,
            mentions: usersToKick
        });
    } catch (error) {
        console.error('Error in kick command:', error);
        await sock.sendMessage(chatId, {
            text: 'Failed to kick user(s)!'
        });
    }
}

module.exports = kickCommand;
