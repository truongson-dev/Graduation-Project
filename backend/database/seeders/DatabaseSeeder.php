<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            CommunityTopicTagSeeder::class,
            LearningPathSeeder::class,
        ]);

        // Ensure default administrator account exists
        $adminEmail = env('ADMIN_DEFAULT_EMAIL', 'admin@softskill.test');
        $admin = User::firstOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'System Administrator',
                'password' => env('ADMIN_DEFAULT_PASSWORD', 'AdminPassword123!'),
                'status' => 'active',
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

