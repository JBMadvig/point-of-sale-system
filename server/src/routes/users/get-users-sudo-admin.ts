import { Type } from '@sinclair/typebox';
import { FastifyPluginCallback, FastifySchema } from 'fastify';

import { requireRole } from '@lib/auth-hooks';
import { FastifyReplyTypebox, FastifyRequestTypebox } from '@lib/fastify-types';
import { UserModel } from '@lib/mongodb/models/user.model';
import { userDashboardSchema } from '@lib/schemas/user.schema';
import { userResponse } from '@lib/user-response';

export default <FastifyPluginCallback>function (app, opts, done) {
    const schema = {
        response: {
            200: Type.Array(userDashboardSchema),
        },
    } satisfies FastifySchema;

    app.route({
        url: '/sudo-admin-data',
        method: 'GET',
        schema,
        preHandler: [ requireRole([ 'sudo-admin' ]) ],
        handler: async (
            req: FastifyRequestTypebox<typeof schema>,
            reply: FastifyReplyTypebox<typeof schema>,
        ) => {
            // Fetch all user data for sudo-admin panel. This is only accessible for sudo-admins, so we can include users with role "sudo-admin"
            const users = await UserModel.find();

            // Get users currency setting for convertion of prices and values
            const user = await UserModel.findById(req.user.userId).select('currency');
            const currency = user?.currency || 'DKK';

            await reply.send(users.map(entry => userResponse(entry, currency)));
        },
    });

    done();
};
