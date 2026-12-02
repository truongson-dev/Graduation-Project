<?php

namespace App\Http\Controllers\Api\V1\Teacher;

use App\Http\Controllers\Controller;
use App\Models\TeacherClass;
use Illuminate\Http\Request;

class TeacherClassController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(['data' => TeacherClass::where('teacher_id', $request->user()->id)->withCount('students')->orderBy('name')->get()]);
    }

    public function show(Request $request, TeacherClass $teacherClass)
    {
        abort_unless($teacherClass->teacher_id === $request->user()->id, 403);

        return response()->json(['data' => $teacherClass->load(['students:id,name,email,status'])]);
    }
}
