const fetch = require('node-fetch');
const { getProfilePic } = require('../lib/commandUtils');

const DEFAULT_AVATAR = 'https://telegra.ph/file/24fa902ead26340f3df2c.png';

async function stupidCommand(sock, chatId, quotedMsg, mentionedJid, sender, args) {
    try {
        const who = quotedMsg
            ? quotedMsg.sender
            : mentionedJid && mentionedJid[0]
                ? mentionedJid[0]
                : sender;

        const text = args && args.length > 0 ? args.join(' ') : 'im+stupid';

        const avatarUrl = await getProfilePic(sock, who, DEFAULT_AVATAR);

        const apiUrl = `https://some-random-api.com/canvas/misc/its-so-stupid?avatar=${encodeURIComponent(avatarUrl)}&dog=${encodeURIComponent(text)}`;
        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error(`API responded with status: ${response.status}`);
        }

        const imageBuffer = await response.buffer();

        await sock.sendMessage(chatId, {
            image: imageBuffer,
            caption: `*@${who.split('@')[0]}*`,
            mentions: [who]
        });

    } catch (error) {
        console.error('Error in stupid command:', error);
        await sock.sendMessage(chatId, {
            text: 'Sorry, I couldn\'t generate the stupid card. Please try again later!'
        });
    }
}

module.exports = { stupidCommand };
