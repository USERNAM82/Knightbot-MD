const fs = require('fs');
const { channelInfo } = require('../lib/messageConfig');
const { getTargetUser } = require('../lib/commandUtils');

async function banCommand(sock, chatId, message) {
    const userToBan = getTargetUser(message);

    if (!userToBan) {
        await sock.sendMessage(chatId, {
            text: 'Please mention the user or reply to their message to ban!',
            ...channelInfo
        });
        return;
    }

    try {
        const bannedUsers = JSON.parse(fs.readFileSync('./data/banned.json'));
        if (!bannedUsers.includes(userToBan)) {
            bannedUsers.push(userToBan);
            fs.writeFileSync('./data/banned.json', JSON.stringify(bannedUsers, null, 2));

            await sock.sendMessage(chatId, {
                text: `Successfully banned @${userToBan.split('@')[0]}!`,
                mentions: [userToBan],
                ...channelInfo
            });
        } else {
            await sock.sendMessage(chatId, {
                text: `${userToBan.split('@')[0]} is already banned!`,
                mentions: [userToBan],
                ...channelInfo
            });
        }
    } catch (error) {
        console.error('Error in ban command:', error);
        await sock.sendMessage(chatId, { text: 'Failed to ban user!', ...channelInfo });
    }
}

module.exports = banCommand;
