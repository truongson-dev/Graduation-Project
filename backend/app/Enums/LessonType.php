<?php

namespace App\Enums;

enum LessonType: string
{
    case Theory = 'theory';
    case Quiz = 'quiz';
    case Writing = 'writing';
    case Video = 'video';
    case Postcard = 'postcard';
    case Document = 'document';
}
