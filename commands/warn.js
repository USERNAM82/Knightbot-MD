const fs = require('fs');
const path = require('path');
const { requireAdmin, requireGroup, getTargetUser, formatMention } = require('../lib/commandUtils');

const databaseDir = path.join(process.cwd(), 'data');
const warningsPath = path.join(databaseDir, 'warnings.json');

function initializeWarningsFile() {
    if (!fs.existsSync(databaseDir)) {
        fs.mkdirSync(databaseDir, { recursive: true });
    }
    if (!fs.existsSync(warningsPath)) {
        fs.writeFileSync(warningsPath, JSON.stringify({}), 'utf8');
    }
}

async function warnCommand(sock, chatId, senderId, mentionedJids, message) {
    try {
        initializeWarningsFile();

        if (!await requireGroup(sock, chatId)) return;

        const allowed = await requireAdmin(sock, chatId, senderId, {
            commandName: 'warn command',
        });
        if (!allowed) return;

        const userToWarn = getTargetUser(message, { mentionedJids });

        if (!userToWarn) {
            await sock.sendMessage(chatId, {
                text: 'Please mention the user or reply to their message to warn!'
            });
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 1000));

        let warnings = {};
        try {
            warnings = JSON.parse(fs.readFileSync(warningsPath, 'utf8'));
        } catch {
            warnings = {};
        }

        if (!warnings[chatId]) warnings[chatId] = {};
        if (!warnings[chatId][userToWarn]) warnings[chatId][userToWarn] = 0;

        warnings[chatId][userToWarn]++;
        fs.writeFileSync(warningsPath, JSON.stringify(warnings, null, 2));

        const warningMessage = `*\u300EWARNING ALERT\u300F*\n\n` +
            `\u{1F464} *Warned User:* ${formatMention(userToWarn)}\n` +
            `\u26A0\uFE0F *Warning Count:* ${warnings[chatId][userToWarn]}/3\n` +
            `\u{1F451} *Warned By:* ${formatMention(senderId)}\n\n` +
            `\u{1F4C5} *Date:* ${new Date().toLocaleString()}`;

        await sock.sendMessage(chatId, {
            text: warningMessage,
            mentions: [userToWarn, senderId]
        });

        if (warnings[chatId][userToWarn] >= 3) {
            await new Promise(resolve => setTimeout(resolve, 1000));

            await sock.groupParticipantsUpdate(chatId, [userToWarn], "remove");
            delete warnings[chatId][userToWarn];
            fs.writeFileSync(warningsPath, JSON.stringify(warnings, null, 2));

            const kickMessage = `*\u300EAUTO-KICK\u300F*\n\n` +
                `${formatMention(userToWarn)} has been removed from the group after receiving 3 warnings! \u26A0\uFE0F`;

            await sock.sendMessage(chatId, {
                text: kickMessage,
                mentions: [userToWarn]
            });
        }
    } catch (error) {
        console.error('Error in warn command:', error);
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
                    text: 'Failed to warn user!'
                });
            } catch (sendError) {
                console.error('Error sending error message:', sendError);
            }
        }
    }
}

module.exports = warnCommand;
