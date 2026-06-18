const axios = require('axios');
const { channelInfo } = require('../lib/messageConfig');
const { getTargetUser, getProfilePic } = require('../lib/commandUtils');

async function wastedCommand(sock, chatId, message) {
    const userToWaste = getTargetUser(message);

    if (!userToWaste) {
        await sock.sendMessage(chatId, {
            text: 'Please mention someone or reply to their message to waste them!',
            ...channelInfo
        });
        return;
    }

    try {
        const profilePic = await getProfilePic(sock, userToWaste);

        const wastedResponse = await axios.get(
            `https://some-random-api.com/canvas/overlay/wasted?avatar=${encodeURIComponent(profilePic)}`,
            { responseType: 'arraybuffer' }
        );

        await sock.sendMessage(chatId, {
            image: Buffer.from(wastedResponse.data),
            caption: `\u26B0 *Wasted* : ${userToWaste.split('@')[0]} \u{1F480}\nRest in pieces!`,
            mentions: [userToWaste],
            ...channelInfo
        });

    } catch (error) {
        console.error('Error in wasted command:', error);
        await sock.sendMessage(chatId, {
            text: 'Failed to create wasted image! Try again later.',
            ...channelInfo
        });
    }
}

module.exports = wastedCommand;
