<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $adminEmail = config('app.seed_admin_email');
        $adminPassword = config('app.seed_admin_password');

        $hasEmail = is_string($adminEmail) && trim($adminEmail) !== '';
        $hasPassword = is_string($adminPassword) && $adminPassword !== '';

        if (! $hasEmail || ! $hasPassword) {
            if (app()->isProduction()) {
                throw new RuntimeException('ADMIN_EMAIL and ADMIN_PASSWORD must be configured before running DatabaseSeeder in production.');
            }

            $adminEmail = $hasEmail ? $adminEmail : 'admin@softskill.test';
            $adminPassword = $hasPassword ? $adminPassword : 'AdminPassword123!';
        }

        $this->call([
            RoleSeeder::class,
            CommunityTopicTagSeeder::class,
            CourseSeeder::class,
            DebateTopicSeeder::class,
        ]);

        // Ensure default administrator account exists
        $admin = User::firstOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'System Administrator',
                'password' => $adminPassword,
            ]
        );

        if (! $admin->email_verified_at) {
            $admin->email_verified_at = now();
            $admin->save();
        }

        if (! $admin->hasRole('admin')) {
            $admin->assignRole('admin');
        }
    }
}
