const fs = require('fs');
const path = require('path');

const BANNED_PATH = path.join(__dirname, '../../data/banned.json');

describe('banCommand', () => {
    let sock;
    let banCommand;
    let originalBannedData;

    beforeAll(() => {
        if (fs.existsSync(BANNED_PATH)) {
            originalBannedData = fs.readFileSync(BANNED_PATH, 'utf8');
        }
    });

    afterAll(() => {
        if (originalBannedData) {
            fs.writeFileSync(BANNED_PATH, originalBannedData);
        }
    });

    beforeEach(() => {
        jest.resetModules();

        // Write a clean banned.json
        fs.writeFileSync(BANNED_PATH, JSON.stringify([], null, 2));

        // Mock messageConfig
        jest.mock('../../lib/messageConfig', () => ({
            channelInfo: {},
        }));

        sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
        };

        banCommand = require('../../commands/ban');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should ask to mention user when no user specified', async () => {
        const message = { message: { conversation: '.ban' } };
        await banCommand(sock, 'chat1', message);
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', expect.objectContaining({
            text: expect.stringContaining('mention the user'),
        }));
    });

    it('should ban a mentioned user', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        mentionedJid: ['user1@s.whatsapp.net'],
                    },
                },
            },
        };

        await banCommand(sock, 'chat1', message);

        const bannedUsers = JSON.parse(fs.readFileSync(BANNED_PATH, 'utf8'));
        expect(bannedUsers).toContain('user1@s.whatsapp.net');
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', expect.objectContaining({
            text: expect.stringContaining('Successfully banned'),
        }));
    });

    it('should ban a replied-to user', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        participant: 'user2@s.whatsapp.net',
                    },
                },
            },
        };

        await banCommand(sock, 'chat1', message);

        const bannedUsers = JSON.parse(fs.readFileSync(BANNED_PATH, 'utf8'));
        expect(bannedUsers).toContain('user2@s.whatsapp.net');
    });

    it('should not duplicate if user already banned', async () => {
        fs.writeFileSync(BANNED_PATH, JSON.stringify(['user1@s.whatsapp.net'], null, 2));

        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        mentionedJid: ['user1@s.whatsapp.net'],
                    },
                },
            },
        };

        await banCommand(sock, 'chat1', message);

        const bannedUsers = JSON.parse(fs.readFileSync(BANNED_PATH, 'utf8'));
        expect(bannedUsers.filter(u => u === 'user1@s.whatsapp.net')).toHaveLength(1);
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', expect.objectContaining({
            text: expect.stringContaining('already banned'),
        }));
    });
});
