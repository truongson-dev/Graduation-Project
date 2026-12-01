<?php

namespace Database\Seeders;

use App\Models\TeacherClass;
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
        $adminEmail = (string) config('seed.admin_email');
        $admin = User::firstOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'System Administrator',
                'password' => (string) config('seed.admin_password'),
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

        // Ensure the default instructor account exists for the teacher workspace.
        $teacherEmail = (string) config('seed.teacher_email');
        $teacher = User::firstOrCreate(
            ['email' => $teacherEmail],
            [
                'name' => 'Giáo viên SoftSkill',
                'password' => (string) config('seed.teacher_password'),
                'status' => 'active',
            ]
        );

        if (! $teacher->email_verified_at) {
            $teacher->email_verified_at = now();
            $teacher->save();
        }

        if (! $teacher->hasRole('instructor')) {
            $teacher->assignRole('instructor');
        }

        $class = TeacherClass::firstOrCreate(
            ['code' => '24CNTT1A'],
            ['teacher_id' => $teacher->id, 'name' => 'Lớp 24CNTT1A', 'description' => 'Lớp Công nghệ thông tin khóa 24.']
        );
        $studentIds = User::role('student')->pluck('id');
        $class->students()->syncWithoutDetaching($studentIds);
    }
}
