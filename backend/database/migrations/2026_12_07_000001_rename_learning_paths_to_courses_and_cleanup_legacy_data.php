<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('sections', 'learning_path_id') && ! Schema::hasColumn('sections', 'course_id')) {
            Schema::table('sections', function (Blueprint $table): void {
                if (Schema::hasForeignKey('sections', 'sections_learning_path_id_foreign')) {
                    $table->dropForeign('sections_learning_path_id_foreign');
                }
                if (Schema::hasIndex('sections', 'sections_learning_path_id_foreign')) {
                    $table->dropIndex('sections_learning_path_id_foreign');
                }
                $table->renameColumn('learning_path_id', 'course_id');
            });
        }

        if (Schema::hasTable('learning_paths') && ! Schema::hasTable('courses')) {
            Schema::rename('learning_paths', 'courses');
        }

        if (Schema::hasColumn('sections', 'course_id') && Schema::hasTable('courses')) {
            if (! Schema::hasForeignKey('sections', 'sections_course_id_foreign')) {
                Schema::table('sections', function (Blueprint $table): void {
                    $table->foreign('course_id', 'sections_course_id_foreign')
                        ->references('id')
                        ->on('courses')
                        ->cascadeOnDelete();
                });
            }
        }

        if (Schema::hasTable('courses') && Schema::hasTable('sections')) {
            $emptyCourseIds = DB::table('courses')
                ->whereIn('slug', ['thuyet-trinh-cuon-hut', 'phong-van-chuyen-nghiep'])
                ->whereNotExists(function ($query): void {
                    $query->select(DB::raw(1))
                        ->from('sections')
                        ->whereColumn('sections.course_id', 'courses.id');
                })
                ->pluck('id');

            if ($emptyCourseIds->isNotEmpty()) {
                DB::table('courses')->whereIn('id', $emptyCourseIds)->delete();
            }
        }

        Schema::dropIfExists('teacher_class_user');
        Schema::dropIfExists('teacher_classes');

        if (Schema::hasTable('roles')) {
            $instructorRole = DB::table('roles')
                ->where('name', 'instructor')
                ->where('guard_name', 'web')
                ->first();
            $moderatorRole = DB::table('roles')
                ->where('name', 'moderator')
                ->where('guard_name', 'web')
                ->first();

            if ($instructorRole && ! $moderatorRole) {
                DB::table('roles')
                    ->where('id', $instructorRole->id)
                    ->update(['name' => 'moderator', 'updated_at' => now()]);
            } elseif ($instructorRole && $moderatorRole) {
                if (Schema::hasTable('model_has_roles')) {
                    $existingModelIds = DB::table('model_has_roles')
                        ->where('role_id', $moderatorRole->id)
                        ->pluck('model_id');
                    DB::table('model_has_roles')
                        ->where('role_id', $instructorRole->id)
                        ->whereNotIn('model_id', $existingModelIds)
                        ->update(['role_id' => $moderatorRole->id]);
                    DB::table('model_has_roles')
                        ->where('role_id', $instructorRole->id)
                        ->delete();
                }
                DB::table('roles')->where('id', $instructorRole->id)->delete();
            }
        }

        $seededAdmin = DB::table('users')->where('email', 'admin@softskill.test')->first();
        if ($seededAdmin) {
            DB::table('users')
                ->where('id', $seededAdmin->id)
                ->update([
                    'status' => 'active',
                    'updated_at' => now(),
                ]);

            $adminRoleId = DB::table('roles')
                ->where('name', 'admin')
                ->where('guard_name', 'web')
                ->value('id');

            if ($adminRoleId && Schema::hasTable('model_has_roles')) {
                DB::table('model_has_roles')
                    ->where('model_type', User::class)
                    ->where('model_id', $seededAdmin->id)
                    ->delete();

                DB::table('model_has_roles')->insert([
                    'role_id' => $adminRoleId,
                    'model_type' => User::class,
                    'model_id' => $seededAdmin->id,
                ]);
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        if (Schema::hasTable('roles')) {
            $moderatorRole = DB::table('roles')
                ->where('name', 'moderator')
                ->where('guard_name', 'web')
                ->first();
            $instructorRole = DB::table('roles')
                ->where('name', 'instructor')
                ->where('guard_name', 'web')
                ->first();

            if ($moderatorRole && ! $instructorRole) {
                DB::table('roles')
                    ->where('id', $moderatorRole->id)
                    ->update(['name' => 'instructor', 'updated_at' => now()]);
            }
        }

        if (Schema::hasColumn('sections', 'course_id') && ! Schema::hasColumn('sections', 'learning_path_id')) {
            Schema::table('sections', function (Blueprint $table): void {
                if (Schema::hasForeignKey('sections', 'sections_course_id_foreign')) {
                    $table->dropForeign('sections_course_id_foreign');
                }
                if (Schema::hasIndex('sections', 'sections_course_id_foreign')) {
                    $table->dropIndex('sections_course_id_foreign');
                }
                $table->renameColumn('course_id', 'learning_path_id');
            });
        }

        if (Schema::hasTable('courses') && ! Schema::hasTable('learning_paths')) {
            Schema::rename('courses', 'learning_paths');
        }

        if (Schema::hasColumn('sections', 'learning_path_id') && Schema::hasTable('learning_paths')) {
            if (! Schema::hasForeignKey('sections', 'sections_learning_path_id_foreign')) {
                Schema::table('sections', function (Blueprint $table): void {
                    $table->foreign('learning_path_id', 'sections_learning_path_id_foreign')
                        ->references('id')
                        ->on('learning_paths')
                        ->cascadeOnDelete();
                });
            }
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
