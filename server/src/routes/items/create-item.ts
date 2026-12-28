import { convertToDKK } from '@services/currency.service';
import { Type } from '@sinclair/typebox';
import { FastifyPluginCallback, FastifySchema } from 'fastify';
import { MongoServerError } from 'mongodb';

import { authenticateHook } from '@lib/auth-hooks';
import { FastifyReplyTypebox, FastifyRequestTypebox } from '@lib/fastify-types';
import { ConflictError, ForbiddenError, InternalServerError } from '@lib/http-errors';
import { ItemModel } from '@lib/mongodb/models/item.model';
import {
    CollectionItemSchema,
    PrimaryItemUnionCategories,
} from '@lib/schemas/item.schema';

export default <FastifyPluginCallback>function (app, _opts, done) {
    const schema = {
        body: Type.Object({
            name: Type.String({ pattern: '\\S' }),
            company: Type.String({ pattern: '\\S' }),
            primaryCategory: PrimaryItemUnionCategories,
            secondaryCategory: Type.String(),
            abv: Type.Number({ minimum: 0, maximum: 100 }),
            volume: Type.Number({ minimum: 0 }),
            price: Type.Number({ minimum: 0 }),
            currency: Type.String(),
            amount: Type.Number({ exclusiveMinimum: 0 }),
            barcode: Type.Optional(Type.Union([ Type.String(), Type.Null() ])),
        }),
        response: {
            200: Type.Object({
                itemAdded: CollectionItemSchema,
            }),
        },
    } satisfies FastifySchema;

    app.route({
        url: '/create-item',
        method: 'POST',
        schema,
        preHandler: [ authenticateHook ],
        handler: async (
            req: FastifyRequestTypebox<typeof schema>,
            reply: FastifyReplyTypebox<typeof schema>,
        ) => {
            const {
                name,
                company,
                primaryCategory,
                secondaryCategory,
                abv,
                volume,
                price,
                amount,
                currency,
                barcode,
            } = req.body;

            const code = barcode?.trim();
            if (!code && req.user.role !== 'admin' && req.user.role !== 'sudo-admin') {
                throw new ForbiddenError('A product code is required to create an item');
            }

            const convertedPrice = convertToDKK(price, currency);

            const averagePrice = convertedPrice / amount;

            const totalStockValue = convertedPrice;

            const nameFirstLetterCapitalized =
				name.charAt(0).toUpperCase() + name.slice(1);

            const companyFirstLetterCapitalized =
				company.charAt(0).toUpperCase() + company.slice(1);

            const newItem = new ItemModel({
                name: nameFirstLetterCapitalized,
                company: companyFirstLetterCapitalized,
                primaryCategory,
                secondaryCategory,
                abv,
                volume,
                averagePrice,
                currentStock: amount,
                totalStockValue,
                barcode: code || undefined,
            });

            try {
                await newItem.save();
            } catch (error) {
                if (error instanceof MongoServerError && error.code === 11000) {
                    throw new ConflictError('An item with this barcode already exists');
                }
                console.error('Error creating item:', error);
                throw new InternalServerError();
            }

            return reply.status(200).send({
                itemAdded: { ...newItem.toObject(), barcode: newItem.barcode ?? null },
            });
        },
    });

    done();
};
