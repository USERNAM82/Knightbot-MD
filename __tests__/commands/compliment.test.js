const { complimentCommand } = require('../../commands/compliment');

describe('complimentCommand', () => {
    let sock;

    beforeEach(() => {
        sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
        };
    });

    it('should do nothing if message is null', async () => {
        await complimentCommand(sock, 'chat1', null);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should do nothing if chatId is null', async () => {
        await complimentCommand(sock, null, { message: {} });
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should ask to mention someone when no user is targeted', async () => {
        const message = { message: { conversation: '.compliment' } };
        await complimentCommand(sock, 'chat1', message);
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', expect.objectContaining({
            text: expect.stringContaining('mention someone'),
        }));
    });

    it('should send compliment to mentioned user', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        mentionedJid: ['user1@s.whatsapp.net'],
                    },
                },
            },
        };

        await complimentCommand(sock, 'chat1', message);

        // First call may be after the 1000ms delay, but it should be called
        const calls = sock.sendMessage.mock.calls;
        const complimentCall = calls.find(c => c[1].mentions);
        expect(complimentCall).toBeTruthy();
        expect(complimentCall[1].text).toContain('@user1');
        expect(complimentCall[1].mentions).toContain('user1@s.whatsapp.net');
    });

    it('should send compliment to replied user', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        participant: 'user2@s.whatsapp.net',
                    },
                },
            },
        };

        await complimentCommand(sock, 'chat1', message);

        const calls = sock.sendMessage.mock.calls;
        const complimentCall = calls.find(c => c[1].mentions);
        expect(complimentCall).toBeTruthy();
        expect(complimentCall[1].text).toContain('@user2');
    });

    it('should handle rate limiting error', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        mentionedJid: ['user1@s.whatsapp.net'],
                    },
                },
            },
        };

        const error = new Error('Rate limited');
        error.data = 429;
        sock.sendMessage
            .mockRejectedValueOnce(error)
            .mockResolvedValue({});

        await complimentCommand(sock, 'chat1', message);
        // Should try sending retry message
        expect(sock.sendMessage).toHaveBeenCalledTimes(2);
    });
});
