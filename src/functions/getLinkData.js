const { app } = require('@azure/functions');
const { TableClient } = require("@azure/data-tables");

// Connection string should be in your Environment Variables (local.settings.json)
const connectionString = process.env.AzureWebJobsStorage;
const client = TableClient.fromConnectionString(connectionString, "LinkTable");

app.http('GetLinkData', {
    methods: ['GET'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        const linkParam = request.query.get('linkID');

        if (!linkParam) {
            return { status: 400, body: "Please pass a linkID parameter." };
        }

        try {
            // Fetch the specific entity using PartitionKey and RowKey
            const entity = await client.getEntity("Links", linkParam);
            
            return {
                status: 200,
                jsonBody: {
                    id: entity.rowKey,
                    value: entity.TargetValue
                }
            };
        } catch (error) {
            return { status: 404, body: "Link parameter not found in database." };
        }
    }
});