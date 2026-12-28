import { disconnectDevice } from '@services/websocket.service';
import { FastifyPluginCallback, FastifySchema } from 'fastify';

import { clearAuthCookies } from '@lib/cookie-helper';
import { deviceTokenHook } from '@lib/device-auth-hook';
import { FastifyReplyTypebox, FastifyRequestTypebox } from '@lib/fastify-types';
import { posLogoutResponseSchema } from '@lib/schemas/qr-auth.schema';

export default <FastifyPluginCallback>function (app, _opts, done) {
    const schema = {
        response: {
            200: posLogoutResponseSchema,
        },
    } satisfies FastifySchema;

    app.route({
        url: '/pos-logout',
        method: 'POST',
        schema,
        preHandler: [ deviceTokenHook ],
        handler: async (
            req: FastifyRequestTypebox<typeof schema>,
            reply: FastifyReplyTypebox<typeof schema>,
        ) => {
            disconnectDevice(req.device!._id.toString());

            // Clear user session cookies but keep device cookie
            clearAuthCookies(reply);

            await reply.send({ success: true });
        },
    });

    done();
};
