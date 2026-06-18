const fs = require('fs');
const path = require('path');

const TEST_STORE_FILE = path.join(__dirname, '../../test_baileys_store.json');

describe('lightweight_store', () => {
    let store;

    beforeEach(() => {
        jest.resetModules();
        // Clean up test store file
        if (fs.existsSync(TEST_STORE_FILE)) {
            fs.unlinkSync(TEST_STORE_FILE);
        }
        store = require('../../lib/lightweight_store');
        // Reset store state
        store.messages = {};
        store.contacts = {};
        store.chats = {};
    });

    afterEach(() => {
        if (fs.existsSync(TEST_STORE_FILE)) {
            fs.unlinkSync(TEST_STORE_FILE);
        }
    });

    describe('writeToFile / readFromFile', () => {
        it('should write and read store data', () => {
            store.contacts = { 'user1@s.whatsapp.net': { id: 'user1@s.whatsapp.net', name: 'User1' } };
            store.chats = { 'group1@g.us': { id: 'group1@g.us', subject: 'Test Group' } };
            store.messages = {
                'group1@g.us': [{ key: { id: 'msg1', remoteJid: 'group1@g.us' }, message: { conversation: 'hello' } }]
            };

            store.writeToFile(TEST_STORE_FILE);
            expect(fs.existsSync(TEST_STORE_FILE)).toBe(true);

            // Reset and re-read
            store.contacts = {};
            store.chats = {};
            store.messages = {};

            store.readFromFile(TEST_STORE_FILE);
            expect(store.contacts['user1@s.whatsapp.net'].name).toBe('User1');
            expect(store.chats['group1@g.us'].subject).toBe('Test Group');
            expect(store.messages['group1@g.us']).toHaveLength(1);
        });

        it('should handle reading non-existent file', () => {
            store.readFromFile('/tmp/nonexistent_store.json');
            expect(store.contacts).toEqual({});
            expect(store.messages).toEqual({});
        });

        it('should handle write errors gracefully', () => {
            // Writing to an invalid path should not throw
            expect(() => store.writeToFile('/nonexistent/path/store.json')).not.toThrow();
        });
    });

    describe('loadMessage', () => {
        it('should find a message by jid and id', async () => {
            store.messages = {
                'group1@g.us': [
                    { key: { id: 'msg1', remoteJid: 'group1@g.us' }, message: { conversation: 'hello' } },
                    { key: { id: 'msg2', remoteJid: 'group1@g.us' }, message: { conversation: 'world' } },
                ]
            };

            const msg = await store.loadMessage('group1@g.us', 'msg2');
            expect(msg.message.conversation).toBe('world');
        });

        it('should return null for non-existent message', async () => {
            const msg = await store.loadMessage('group1@g.us', 'nonexistent');
            expect(msg).toBeNull();
        });

        it('should return null for non-existent jid', async () => {
            const msg = await store.loadMessage('nonexistent@g.us', 'msg1');
            expect(msg).toBeNull();
        });
    });

    describe('getStats', () => {
        it('should return correct stats for empty store', () => {
            const stats = store.getStats();
            expect(stats.messages).toBe(0);
            expect(stats.contacts).toBe(0);
            expect(stats.chats).toBe(0);
        });

        it('should return correct counts', () => {
            store.contacts = {
                'user1@s.whatsapp.net': { id: 'user1', name: 'U1' },
                'user2@s.whatsapp.net': { id: 'user2', name: 'U2' },
            };
            store.chats = {
                'group1@g.us': { id: 'group1', subject: 'G1' },
            };
            store.messages = {
                'group1@g.us': [
                    { key: { id: 'msg1' } },
                    { key: { id: 'msg2' } },
                    { key: { id: 'msg3' } },
                ]
            };

            const stats = store.getStats();
            expect(stats.messages).toBe(3);
            expect(stats.contacts).toBe(2);
            expect(stats.chats).toBe(1);
        });
    });

    describe('bind', () => {
        it('should handle messages.upsert event', () => {
            const handlers = {};
            const ev = {
                on: (event, handler) => { handlers[event] = handler; },
            };

            store.bind(ev);

            // Simulate messages.upsert
            handlers['messages.upsert']({
                messages: [
                    { key: { id: 'msg1', remoteJid: 'group1@g.us' }, message: { conversation: 'test' } },
                ]
            });

            expect(store.messages['group1@g.us']).toHaveLength(1);
            expect(store.messages['group1@g.us'][0].key.id).toBe('msg1');
        });

        it('should trim messages beyond MAX_MESSAGES', () => {
            const handlers = {};
            const ev = {
                on: (event, handler) => { handlers[event] = handler; },
            };

            store.bind(ev);

            // Add more than MAX_MESSAGES (default 20)
            for (let i = 0; i < 25; i++) {
                handlers['messages.upsert']({
                    messages: [
                        { key: { id: `msg${i}`, remoteJid: 'group1@g.us' }, message: { conversation: `msg ${i}` } },
                    ]
                });
            }

            expect(store.messages['group1@g.us'].length).toBeLessThanOrEqual(20);
        });

        it('should skip messages without remoteJid', () => {
            const handlers = {};
            const ev = {
                on: (event, handler) => { handlers[event] = handler; },
            };

            store.bind(ev);

            handlers['messages.upsert']({
                messages: [{ key: {}, message: { conversation: 'test' } }]
            });

            expect(Object.keys(store.messages)).toHaveLength(0);
        });

        it('should handle contacts.update event', () => {
            const handlers = {};
            const ev = {
                on: (event, handler) => { handlers[event] = handler; },
            };

            store.bind(ev);

            handlers['contacts.update']([
                { id: 'user1@s.whatsapp.net', notify: 'User One' },
            ]);

            expect(store.contacts['user1@s.whatsapp.net'].name).toBe('User One');
        });

        it('should handle chats.set event', () => {
            const handlers = {};
            const ev = {
                on: (event, handler) => { handlers[event] = handler; },
            };

            store.bind(ev);

            handlers['chats.set']([
                { id: 'group1@g.us', subject: 'Test Group' },
            ]);

            expect(store.chats['group1@g.us'].subject).toBe('Test Group');
        });
    });

    describe('cleanupData', () => {
        it('should convert old object format messages to arrays', () => {
            store.messages = {
                'group1@g.us': {
                    msg1: { key: { id: 'msg1' } },
                    msg2: { key: { id: 'msg2' } },
                }
            };

            store.cleanupData();
            expect(Array.isArray(store.messages['group1@g.us'])).toBe(true);
        });
    });
});
