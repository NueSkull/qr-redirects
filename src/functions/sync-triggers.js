const { app } = require('@azure/functions');
const { performSync } = require('./services/syncService');

app.http('manual-sync', {
    authLevel: 'anonymous', 
    methods: ['GET'],
    route: 'trigger-sync-99-alpha-zebra-77', 
    handler: async (request, context) => {
        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                controller.enqueue(encoder.encode("Initiating Full Sync...\n"));
                try {
                    const result = await performSync(context);
                    controller.enqueue(encoder.encode(`\n✅ ${result}\n`));
                } catch (error) {
                    controller.enqueue(encoder.encode(`\n❌ Manual sync failed: ${error.message}\n`));
                } finally {
                    controller.close();
                }
            }
        });

        return { 
            status: 200, 
            body: stream,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        };
    }
});

app.timer('daily-ftp-sync', {
    schedule: '0 0 0 * * *',
    handler: async (myTimer, context) => {
        await performSync(context);
    }
});