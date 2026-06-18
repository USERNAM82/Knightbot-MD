const fetch = require('node-fetch');
const isAdmin = require('./isAdmin');

/**
 * Extract target user JID(s) from a message.
 * Checks mentioned JIDs first, then falls back to replied-to participant.
 *
 * @param {object} message - The incoming message object
 * @param {object} [options]
 * @param {Array} [options.mentionedJids] - Pre-extracted mentioned JIDs (if available)
 * @param {boolean} [options.multiple=false] - Return an array of all mentioned users
 * @returns {string|string[]|null} JID string (or array if multiple=true), or null if none found
 */
function getTargetUser(message, options = {}) {
    const { mentionedJids, multiple = false } = options;

    // Use pre-extracted mentionedJids if provided
    if (mentionedJids && mentionedJids.length > 0) {
        return multiple ? mentionedJids : mentionedJids[0];
    }

    // Check message context for mentioned users
    const contextMentioned = message.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    if (contextMentioned && contextMentioned.length > 0) {
        return multiple ? contextMentioned : contextMentioned[0];
    }

    // Fall back to replied-to message participant
    const participant = message.message?.extendedTextMessage?.contextInfo?.participant;
    if (participant) {
        return multiple ? [participant] : participant;
    }

    return multiple ? [] : null;
}

/**
 * Enforce admin permissions for a command.
 * Sends appropriate error messages and returns false if checks fail.
 *
 * @param {object} sock - The socket connection
 * @param {string} chatId - The chat ID
 * @param {string} senderId - The sender's JID
 * @param {object} [options]
 * @param {string} [options.commandName='this command'] - Name shown in error messages
 * @param {object} [options.quotedMessage] - Message to quote in replies
 * @returns {Promise<boolean>} true if sender is admin and bot is admin
 */
async function requireAdmin(sock, chatId, senderId, options = {}) {
    const { commandName = 'this command', quotedMessage } = options;
    const sendOpts = quotedMessage ? { quoted: quotedMessage } : {};

    try {
        const { isSenderAdmin, isBotAdmin } = await isAdmin(sock, chatId, senderId);

        if (!isBotAdmin) {
            await sock.sendMessage(chatId, {
                text: 'Please make the bot an admin first.'
            }, sendOpts);
            return false;
        }

        if (!isSenderAdmin) {
            await sock.sendMessage(chatId, {
                text: `Only group admins can use the ${commandName}.`
            }, sendOpts);
            return false;
        }

        return true;
    } catch (error) {
        console.error(`Error checking admin status for ${commandName}:`, error);
        await sock.sendMessage(chatId, {
            text: 'Please make sure the bot is an admin of this group.'
        }, sendOpts);
        return false;
    }
}

/**
 * Check if a chat is a group. Sends an error message if not.
 *
 * @param {object} sock - The socket connection
 * @param {string} chatId - The chat ID
 * @param {object} [options]
 * @param {object} [options.quotedMessage] - Message to quote in reply
 * @returns {Promise<boolean>} true if it's a group chat
 */
async function requireGroup(sock, chatId, options = {}) {
    const { quotedMessage } = options;
    if (chatId.endsWith('@g.us')) return true;

    const sendOpts = quotedMessage ? { quoted: quotedMessage } : {};
    await sock.sendMessage(chatId, {
        text: 'This command can only be used in groups.'
    }, sendOpts);
    return false;
}

/**
 * Fetch a text result from the ShizoAPI.
 * Many commands use the same pattern: fetch text from shizoapi, send it as a quoted reply.
 *
 * @param {object} sock - The socket connection
 * @param {string} chatId - The chat ID
 * @param {object} message - The message to quote
 * @param {string} endpoint - The API endpoint path (e.g. 'texts/truth', 'texts/dare')
 * @param {string} errorLabel - Label for error messages (e.g. 'truth', 'dare')
 * @returns {Promise<void>}
 */
async function fetchShizoText(sock, chatId, message, endpoint, errorLabel) {
    try {
        const apikey = 'shizo';
        const res = await fetch(`https://shizoapi.onrender.com/api/${endpoint}?apikey=${apikey}`);

        if (!res.ok) {
            throw new Error(await res.text());
        }

        const json = await res.json();
        const text = json.result;

        await sock.sendMessage(chatId, { text }, { quoted: message });
    } catch (error) {
        console.error(`Error in ${errorLabel} command:`, error);
        await sock.sendMessage(chatId, {
            text: `❌ Failed to get ${errorLabel}. Please try again later!`
        }, { quoted: message });
    }
}

/**
 * Pick a random item from an array and send it directed at a mentioned/replied user.
 * Used by commands like compliment and insult.
 *
 * @param {object} sock - The socket connection
 * @param {string} chatId - The chat ID
 * @param {object} message - The incoming message
 * @param {object} options
 * @param {string[]} options.items - Array of strings to pick from
 * @param {string} options.noTargetText - Text to send when no user is targeted
 * @param {string} options.errorLabel - Label for error logging
 * @returns {Promise<void>}
 */
async function sendRandomToUser(sock, chatId, message, options) {
    const { items, noTargetText, errorLabel } = options;

    try {
        if (!message || !chatId) return;

        const targetUser = getTargetUser(message);

        if (!targetUser) {
            await sock.sendMessage(chatId, { text: noTargetText });
            return;
        }

        const randomItem = items[Math.floor(Math.random() * items.length)];

        await new Promise(resolve => setTimeout(resolve, 1000));

        await sock.sendMessage(chatId, {
            text: `Hey @${targetUser.split('@')[0]}, ${randomItem}`,
            mentions: [targetUser]
        });
    } catch (error) {
        console.error(`Error in ${errorLabel} command:`, error);
        if (error.data === 429) {
            await new Promise(resolve => setTimeout(resolve, 2000));
            try {
                await sock.sendMessage(chatId, {
                    text: 'Please try again in a few seconds.'
                });
            } catch (retryError) {
                console.error('Error sending retry message:', retryError);
            }
        } else {
            try {
                await sock.sendMessage(chatId, {
                    text: `An error occurred while sending the ${errorLabel}.`
                });
            } catch (sendError) {
                console.error('Error sending error message:', sendError);
            }
        }
    }
}

/**
 * Get a user's profile picture URL with a fallback default.
 *
 * @param {object} sock - The socket connection
 * @param {string} jid - The user's JID
 * @param {string} [fallback='https://i.imgur.com/2wzGhpF.jpeg'] - Fallback URL
 * @returns {Promise<string>} The profile picture URL
 */
async function getProfilePic(sock, jid, fallback = 'https://i.imgur.com/2wzGhpF.jpeg') {
    try {
        return await sock.profilePictureUrl(jid, 'image');
    } catch {
        return fallback;
    }
}

/**
 * Format a JID to a mention string (e.g. '@1234567890')
 *
 * @param {string} jid - The user's JID
 * @returns {string} Formatted mention string
 */
function formatMention(jid) {
    return `@${jid.split('@')[0]}`;
}

/**
 * Extract message text from various message types.
 *
 * @param {object} message - The message object
 * @returns {string} The extracted text
 */
function getMessageText(message) {
    return message.message?.conversation ||
           message.message?.extendedTextMessage?.text ||
           message.message?.imageMessage?.caption ||
           '';
}

module.exports = {
    getTargetUser,
    requireAdmin,
    requireGroup,
    fetchShizoText,
    sendRandomToUser,
    getProfilePic,
    formatMention,
    getMessageText,
};
