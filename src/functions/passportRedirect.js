const { app } = require('@azure/functions');
const { TableClient } = require("@azure/data-tables");

const connectionString = process.env.AzureWebJobsStorage;
const client = TableClient.fromConnectionString(connectionString, "LinkTable");

app.http('passport-redirect', {
    methods: ['GET'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        const code = request.query.get('code');

        if (!code) {
            return { status: 400, body: "Please provide a product code, for example JH001." };
        }

        try {
            const entity = await client.getEntity("Links", code);
            return {
                status: 302,
                headers: { 'Location': entity.TargetValue }
            };
        } catch (error) {
            return { status: 404, body: "Redirect target not found." };
        }
    }
});