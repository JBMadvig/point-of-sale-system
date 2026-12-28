import { convertFromDKK, displayCurrency } from '@services/currency.service';

import { UserDocument } from './mongodb/models/user.model';

export function userResponse(user: UserDocument, preferredCurrency = user.currency) {
    const currency = displayCurrency(preferredCurrency);
    return {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        balance: convertFromDKK(user.balance, currency),
        currency,
        preferredCurrency: user.currency,
        tokenVersion: user.tokenVersion,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}
