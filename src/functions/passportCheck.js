const { app } = require('@azure/functions');
const { TableClient, odata } = require("@azure/data-tables");
const cors = require("cors");
const allowedOrigins = /^https?:\/\/(?:shop\.ralawise\.com)$/;
const corsOptions = {
  origin: allowedOrigins,
  optionsSuccessStatus: 200 
}
app.use(cors(corsOptions));
const connectionString = process.env.AzureWebJobsStorage;
const client = TableClient.fromConnectionString(connectionString, "LinkTable");

app.http('passport-check', {
    methods: ['GET'],
    authLevel: 'anonymous',
    handler: async (request, context) => {
        const productCode = request.query.get('code');

        if (!productCode || productCode.length < 5) {
            return { status: 400, body: "Please provide a product code, for example JH001." };
        }

        const prefix = productCode.substring(0, 5);
        const nextPrefix = prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);

        try {
            const results = [];
            const queryResults = client.listEntities({
                queryOptions: {
                    filter: odata`PartitionKey eq 'Links' and RowKey ge ${prefix} and RowKey lt ${nextPrefix}`
                }
            });

            for await (const entity of queryResults) {
                results.push({
                    id: entity.rowKey,
                    redirectUrl: `${request.url.split('/api/')[0]}/api/passport-redirect?code=${entity.rowKey}`
                });
            }

            if (results.length === 0) {
                return { status: 404, jsonBody: { exists: false } };
            }

            return {
                status: 200,
                jsonBody: {
                    exists: true,
                    count: results.length,
                    products: results
                }
            };
        } catch (error) {
            return { status: 500, body: "Error." };
        }
    }
});