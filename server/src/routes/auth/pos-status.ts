import { connectedDevice } from '@services/websocket.service';
import { FastifyPluginCallback, FastifySchema } from 'fastify';

import { authenticateHook } from '@lib/auth-hooks';
import { FastifyReplyTypebox, FastifyRequestTypebox } from '@lib/fastify-types';
import { posStatusResponseSchema } from '@lib/schemas/qr-auth.schema';

export default <FastifyPluginCallback>function (app, _opts, done) {
    const schema = {
        response: {
            200: posStatusResponseSchema,
        },
    } satisfies FastifySchema;

    app.route({
        url: '/pos-status',
        method: 'GET',
        schema,
        preHandler: [ authenticateHook ],
        handler: async (
            req: FastifyRequestTypebox<typeof schema>,
            reply: FastifyReplyTypebox<typeof schema>,
        ) => {
            const device = connectedDevice(req.user);
            if (!device) return reply.send({ loggedIn: false });

            return reply.send({
                loggedIn: true,
                userId: req.user.userId,
                deviceName: device.deviceName,
            });
        },
    });

    done();
};
