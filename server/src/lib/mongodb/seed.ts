import { UserModel, UserRoles } from './models/user.model';

export async function seedDatabase() {
    const email = process.env.SEED_ADMIN_EMAIL;
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (process.env.NODE_ENV === 'production' || (!email && !password)) return;
    if (!email || !password || password.length < 8) {
        throw new Error('Provide a seed email and a password of at least 8 characters');
    }

    // Only bootstrap an empty database. Renaming a user must never recreate the account.
    if (await UserModel.exists({})) return;

    await UserModel.create({
        name: 'SUDO Admin User',
        email,
        password,
        role: UserRoles.SUDO_ADMIN,
    });
}
