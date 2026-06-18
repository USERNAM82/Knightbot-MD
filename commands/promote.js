const { getTargetUser, formatMention } = require('../lib/commandUtils');

async function promoteCommand(sock, chatId, mentionedJids, message) {
    const userToPromote = getTargetUser(message, { mentionedJids, multiple: true });

    if (userToPromote.length === 0) {
        await sock.sendMessage(chatId, {
            text: 'Please mention the user or reply to their message to promote!'
        });
        return;
    }

    try {
        await sock.groupParticipantsUpdate(chatId, userToPromote, "promote");

        const usernames = userToPromote.map(formatMention);
        const promoterJid = sock.user.id;

        const promotionMessage = `*\u300EGROUP PROMOTION\u300F*\n\n` +
            `\u{1F465} *Promoted User${userToPromote.length > 1 ? 's' : ''}:*\n` +
            `${usernames.map(name => `\u2022 ${name}`).join('\n')}\n\n` +
            `\u{1F451} *Promoted By:* ${formatMention(promoterJid)}\n\n` +
            `\u{1F4C5} *Date:* ${new Date().toLocaleString()}`;
        await sock.sendMessage(chatId, {
            text: promotionMessage,
            mentions: [...userToPromote, promoterJid]
        });
    } catch (error) {
        console.error('Error in promote command:', error);
        await sock.sendMessage(chatId, { text: 'Failed to promote user(s)!'});
    }
}

async function handlePromotionEvent(sock, groupId, participants, author) {
    try {
        const promotedUsernames = participants.map(formatMention);

        let promotedBy;
        let mentionList = [...participants];

        if (author && author.length > 0) {
            promotedBy = formatMention(author);
            mentionList.push(author);
        } else {
            promotedBy = 'System';
        }

        const promotionMessage = `*\u300EGROUP PROMOTION\u300F*\n\n` +
            `\u{1F465} *Promoted User${participants.length > 1 ? 's' : ''}:*\n` +
            `${promotedUsernames.map(name => `\u2022 ${name}`).join('\n')}\n\n` +
            `\u{1F451} *Promoted By:* ${promotedBy}\n\n` +
            `\u{1F4C5} *Date:* ${new Date().toLocaleString()}`;

        await sock.sendMessage(groupId, {
            text: promotionMessage,
            mentions: mentionList
        });
    } catch (error) {
        console.error('Error handling promotion event:', error);
    }
}

module.exports = { promoteCommand, handlePromotionEvent };
