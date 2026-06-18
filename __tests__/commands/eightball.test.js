const { eightBallCommand } = require('../../commands/eightball');

describe('eightBallCommand', () => {
    let sock;

    beforeEach(() => {
        sock = {
            sendMessage: jest.fn().mockResolvedValue({}),
        };
    });

    it('should ask user to provide a question when none given', async () => {
        await eightBallCommand(sock, 'chat1', '');
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', {
            text: 'Please ask a question!',
        });
    });

    it('should ask user to provide a question when undefined', async () => {
        await eightBallCommand(sock, 'chat1', undefined);
        expect(sock.sendMessage).toHaveBeenCalledWith('chat1', {
            text: 'Please ask a question!',
        });
    });

    it('should respond with a valid 8ball answer', async () => {
        const validResponses = [
            "Yes, definitely!",
            "No way!",
            "Ask again later.",
            "It is certain.",
            "Very doubtful.",
            "Without a doubt.",
            "My reply is no.",
            "Signs point to yes."
        ];

        await eightBallCommand(sock, 'chat1', 'Will it rain?');
        expect(sock.sendMessage).toHaveBeenCalledTimes(1);

        const sentText = sock.sendMessage.mock.calls[0][1].text;
        expect(sentText.startsWith('🎱 ')).toBe(true);

        const answer = sentText.replace('🎱 ', '');
        expect(validResponses).toContain(answer);
    });

    it('should always respond with one of the predefined responses', async () => {
        const validResponses = [
            "Yes, definitely!",
            "No way!",
            "Ask again later.",
            "It is certain.",
            "Very doubtful.",
            "Without a doubt.",
            "My reply is no.",
            "Signs point to yes."
        ];

        // Run multiple times to increase confidence
        for (let i = 0; i < 20; i++) {
            sock.sendMessage.mockClear();
            await eightBallCommand(sock, 'chat1', `Question ${i}`);
            const sentText = sock.sendMessage.mock.calls[0][1].text;
            const answer = sentText.replace('🎱 ', '');
            expect(validResponses).toContain(answer);
        }
    });
});
