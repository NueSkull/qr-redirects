const { app } = require('@azure/functions');
const { TableClient } = require("@azure/data-tables");

const connectionString = process.env.AzureWebJobsStorage;

app.http('getLinkData', {
    methods: ['GET'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        if (!connectionString) {
            return { status: 500, body: "Storage connection string is not defined." };
        }

        const client = TableClient.fromConnectionString(connectionString, "LinkTable");
        const linkParam = request.query.get('product');

        if (!linkParam) {
            return { status: 400, body: "Missing linkID parameter." };
        }

        try {
            const entity = await client.getEntity("Links", linkParam);
            
            // This is the server-side equivalent of window.location.href
            return {
                status: 302,
                headers: {
                    'Location': entity.TargetValue
                }
            };
        } catch (error) {
            return { 
                status: 404, 
                body: `The link ID '${linkParam}' was not found.` 
            };
        }
    }
});