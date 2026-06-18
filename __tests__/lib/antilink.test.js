// We test the containsURL helper by extracting it.
// The Antilink function itself requires heavy mocking of Baileys, so we focus on the URL detection.

// containsURL is not exported directly, so we test it via a reimplementation of the regex from antilink.js
// and test the Antilink function behavior with proper mocks.

describe('Antilink - containsURL regex', () => {
    // Replicate the regex from lib/antilink.js
    const urlRegex = /(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s]*)?/i;

    function containsURL(str) {
        return urlRegex.test(str);
    }

    it('should detect http URLs', () => {
        expect(containsURL('check http://example.com')).toBe(true);
    });

    it('should detect https URLs', () => {
        expect(containsURL('visit https://google.com/search')).toBe(true);
    });

    it('should detect URLs without protocol', () => {
        expect(containsURL('go to example.com')).toBe(true);
    });

    it('should detect URLs with subdomains', () => {
        expect(containsURL('www.example.com')).toBe(true);
    });

    it('should detect URLs with paths', () => {
        expect(containsURL('example.com/path/to/page')).toBe(true);
    });

    it('should not detect plain text without dots and TLDs', () => {
        expect(containsURL('hello world')).toBe(false);
    });

    it('should not detect single words', () => {
        expect(containsURL('justtext')).toBe(false);
    });

    it('should detect chat.whatsapp.com links', () => {
        expect(containsURL('https://chat.whatsapp.com/abc123')).toBe(true);
    });
});

describe('Antilink function', () => {
    let Antilink;

    beforeEach(() => {
        jest.resetModules();

        // Mock @whiskeysockets/baileys
        jest.mock('@whiskeysockets/baileys', () => ({
            isJidGroup: (jid) => jid.endsWith('@g.us'),
        }));

        // Mock ../lib/index
        jest.mock('../../lib/index', () => ({
            getAntilink: jest.fn().mockResolvedValue({ enabled: true, action: 'delete' }),
            incrementWarningCount: jest.fn().mockResolvedValue(1),
            resetWarningCount: jest.fn().mockResolvedValue(true),
            isSudo: jest.fn().mockResolvedValue(false),
        }));

        // Mock ../config
        jest.mock('../../config', () => ({
            WARN_COUNT: 3,
        }));

        ({ Antilink } = require('../../lib/antilink'));
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should do nothing for non-group messages', async () => {
        const sock = { sendMessage: jest.fn() };
        const msg = {
            key: { remoteJid: 'user@s.whatsapp.net', participant: 'sender@s.whatsapp.net' },
            message: { conversation: 'https://example.com' },
        };
        await Antilink(msg, sock);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should do nothing if message has no text', async () => {
        const sock = { sendMessage: jest.fn() };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'sender@s.whatsapp.net' },
            message: {},
        };
        await Antilink(msg, sock);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should do nothing if message does not contain URL', async () => {
        const sock = { sendMessage: jest.fn() };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'sender@s.whatsapp.net' },
            message: { conversation: 'just a normal message' },
        };
        await Antilink(msg, sock);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should delete message and warn when URL is detected with delete action', async () => {
        const sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
        };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'sender@s.whatsapp.net' },
            message: { conversation: 'check https://example.com' },
        };
        await Antilink(msg, sock);
        // Should delete and send a warning
        expect(sock.sendMessage).toHaveBeenCalledWith('group@g.us', expect.objectContaining({ delete: msg.key }));
        expect(sock.sendMessage).toHaveBeenCalledWith('group@g.us', expect.objectContaining({
            mentions: ['sender@s.whatsapp.net'],
        }));
    });

    it('should do nothing if sender is sudo', async () => {
        const { isSudo } = require('../../lib/index');
        isSudo.mockResolvedValue(true);

        const sock = { sendMessage: jest.fn() };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'admin@s.whatsapp.net' },
            message: { conversation: 'https://example.com' },
        };
        await Antilink(msg, sock);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should do nothing if no participant in message', async () => {
        const sock = { sendMessage: jest.fn() };
        const msg = {
            key: { remoteJid: 'group@g.us' },
            message: { conversation: 'https://example.com' },
        };
        await Antilink(msg, sock);
        expect(sock.sendMessage).not.toHaveBeenCalled();
    });

    it('should handle kick action', async () => {
        const { getAntilink } = require('../../lib/index');
        getAntilink.mockResolvedValue({ enabled: true, action: 'kick' });

        const sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
            groupParticipantsUpdate: jest.fn().mockResolvedValue({}),
        };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'sender@s.whatsapp.net' },
            message: { conversation: 'https://spam.com' },
        };
        await Antilink(msg, sock);
        expect(sock.groupParticipantsUpdate).toHaveBeenCalledWith(
            'group@g.us', ['sender@s.whatsapp.net'], 'remove'
        );
    });

    it('should handle warn action and increment warning count', async () => {
        const { getAntilink, incrementWarningCount } = require('../../lib/index');
        getAntilink.mockResolvedValue({ enabled: true, action: 'warn' });
        incrementWarningCount.mockResolvedValue(1);

        const sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
        };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'sender@s.whatsapp.net' },
            message: { conversation: 'https://spam.com' },
        };
        await Antilink(msg, sock);
        expect(incrementWarningCount).toHaveBeenCalledWith('group@g.us', 'sender@s.whatsapp.net');
    });

    it('should kick user after reaching max warnings', async () => {
        const { getAntilink, incrementWarningCount, resetWarningCount } = require('../../lib/index');
        getAntilink.mockResolvedValue({ enabled: true, action: 'warn' });
        incrementWarningCount.mockResolvedValue(3); // equals WARN_COUNT

        const sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
            groupParticipantsUpdate: jest.fn().mockResolvedValue({}),
        };
        const msg = {
            key: { remoteJid: 'group@g.us', participant: 'sender@s.whatsapp.net' },
            message: { conversation: 'https://spam.com' },
        };
        await Antilink(msg, sock);
        expect(sock.groupParticipantsUpdate).toHaveBeenCalledWith(
            'group@g.us', ['sender@s.whatsapp.net'], 'remove'
        );
        expect(resetWarningCount).toHaveBeenCalledWith('group@g.us', 'sender@s.whatsapp.net');
    });
});
