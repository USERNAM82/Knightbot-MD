const { insultCommand } = require('../../commands/insult');

describe('insultCommand', () => {
    let sock;

    beforeEach(() => {
        sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
        };
    });

    it('should do nothing if message is null', async () => {
        await insultCommand(sock, 'chat1', null);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should do nothing if chatId is null', async () => {
        await insultCommand(sock, null, { message: {} });
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should ask to mention someone when no user targeted', async () => {
        const message = { message: { conversation: '.insult' } };
        await insultCommand(sock, 'chat1', message);
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', expect.objectContaining({
            text: expect.stringContaining('mention someone'),
        }));
    });

    it('should send insult to mentioned user', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        mentionedJid: ['user1@s.whatsapp.net'],
                    },
                },
            },
        };

        await insultCommand(sock, 'chat1', message);

        const calls = sock.sendMessage.mock.calls;
        const insultCall = calls.find(c => c[1].mentions);
        expect(insultCall).toBeTruthy();
        expect(insultCall[1].text).toContain('@user1');
        expect(insultCall[1].mentions).toContain('user1@s.whatsapp.net');
    });

    it('should send insult to replied user', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        participant: 'user2@s.whatsapp.net',
                    },
                },
            },
        };

        await insultCommand(sock, 'chat1', message);

        const calls = sock.sendMessage.mock.calls;
        const insultCall = calls.find(c => c[1].mentions);
        expect(insultCall).toBeTruthy();
        expect(insultCall[1].text).toContain('@user2');
    });

    it('should handle rate limiting error gracefully', async () => {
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

        await insultCommand(sock, 'chat1', message);
        expect(sock.sendMessage).toHaveBeenCalledTimes(2);
    });

    it('should handle non-rate-limit errors', async () => {
        const message = {
            message: {
                extendedTextMessage: {
                    contextInfo: {
                        mentionedJid: ['user1@s.whatsapp.net'],
                    },
                },
            },
        };

        sock.sendMessage
            .mockRejectedValueOnce(new Error('Some error'))
            .mockResolvedValue({});

        await insultCommand(sock, 'chat1', message);
        // Should send error message
        const lastCall = sock.sendMessage.mock.calls[sock.sendMessage.mock.calls.length - 1];
        expect(lastCall[1].text).toContain('error');
    });
});
