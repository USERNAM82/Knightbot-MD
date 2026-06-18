const { requireAdmin, requireGroup, getTargetUser, formatMention } = require('../lib/commandUtils');

async function demoteCommand(sock, chatId, mentionedJids, message) {
    try {
        if (!await requireGroup(sock, chatId)) return;

        const senderId = message.key.participant || message.key.remoteJid;
        const allowed = await requireAdmin(sock, chatId, senderId, {
            commandName: 'demote command',
        });
        if (!allowed) return;

        const userToDemote = getTargetUser(message, { mentionedJids, multiple: true });

        if (userToDemote.length === 0) {
            await sock.sendMessage(chatId, {
                text: 'Please mention the user or reply to their message to demote!'
            });
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 1000));

        await sock.groupParticipantsUpdate(chatId, userToDemote, "demote");

        const usernames = userToDemote.map(formatMention);

        await new Promise(resolve => setTimeout(resolve, 1000));

        const demotionMessage = `*\u300EGROUP DEMOTION\u300F*\n\n` +
            `\u{1F464} *Demoted User${userToDemote.length > 1 ? 's' : ''}:*\n` +
            `${usernames.map(name => `\u2022 ${name}`).join('\n')}\n\n` +
            `\u{1F451} *Demoted By:* ${formatMention(senderId)}\n\n` +
            `\u{1F4C5} *Date:* ${new Date().toLocaleString()}`;

        await sock.sendMessage(chatId, {
            text: demotionMessage,
            mentions: [...userToDemote, senderId]
        });
    } catch (error) {
        console.error('Error in demote command:', error);
        if (error.data === 429) {
            await new Promise(resolve => setTimeout(resolve, 2000));
            try {
                await sock.sendMessage(chatId, {
                    text: 'Rate limit reached. Please try again in a few seconds.'
                });
            } catch (retryError) {
                console.error('Error sending retry message:', retryError);
            }
        } else {
            try {
                await sock.sendMessage(chatId, {
                    text: 'Failed to demote user(s). Make sure the bot is admin and has sufficient permissions.'
                });
            } catch (sendError) {
                console.error('Error sending error message:', sendError);
            }
        }
    }
}

async function handleDemotionEvent(sock, groupId, participants, author) {
    try {
        if (!groupId || !participants) return;

        await new Promise(resolve => setTimeout(resolve, 1000));

        const demotedUsernames = participants.map(formatMention);

        let demotedBy;
        let mentionList = [...participants];

        if (author && author.length > 0) {
            demotedBy = formatMention(author);
            mentionList.push(author);
        } else {
            demotedBy = 'System';
        }

        await new Promise(resolve => setTimeout(resolve, 1000));

        const demotionMessage = `*\u300EGROUP DEMOTION\u300F*\n\n` +
            `\u{1F464} *Demoted User${participants.length > 1 ? 's' : ''}:*\n` +
            `${demotedUsernames.map(name => `\u2022 ${name}`).join('\n')}\n\n` +
            `\u{1F451} *Demoted By:* ${demotedBy}\n\n` +
            `\u{1F4C5} *Date:* ${new Date().toLocaleString()}`;

        await sock.sendMessage(groupId, {
            text: demotionMessage,
            mentions: mentionList
        });
    } catch (error) {
        console.error('Error handling demotion event:', error);
        if (error.data === 429) {
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
}

module.exports = { demoteCommand, handleDemotionEvent };
